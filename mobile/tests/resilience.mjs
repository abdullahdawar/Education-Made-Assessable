import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { vault, utf, enc } from "../src/vault.ts";
import { pack } from "../src/course.ts";
import { submit, engine, merge, credits } from "../src/sync.ts";
import { verify } from "../src/packages.ts";
import { openDB } from "idb";
const password = "test profile passphrase";
const session = async () => ({
  key: "synthetic secret",
  accessToken: "access example",
  refreshToken: "refresh example",
  learnerId: "student",
  deviceId: "device",
});
const add = (d) => {
  d.courses[pack.course] = [{ data: pack, files: {}, digest: "" }];
};
test("encrypted history recovery, account isolation and low space", async () => {
  const a = await vault("a", password, session);
  await a.edit((d) => {
    add(d);
    submit(d, pack, 0, "a", "0");
  });
  const db = await openDB("ema-integrated", 1);
  assert.doesNotMatch(
    JSON.stringify(await db.getAll("profiles")),
    /synthetic secret|refresh example|counting/,
  );
  await assert.rejects(vault("a", "wrong passphrase"));
  const backup = await a.backup(password);
  const b = await vault("b", password, session);
  await b.edit(add);
  await b.restore(password, backup);
  await b.restore(password, backup);
  assert.equal(b.state.history.length, 1);
  const c = await vault("c", password, async () => ({
    ...(await session()),
    learnerId: "other",
  }));
  await assert.rejects(c.restore(password, backup));
  const stale = await vault("a", password);
  await a.edit((d) => {
    d.cursor = "current";
  });
  await assert.rejects(
    stale.edit((d) => {
      d.cursor = "overwrite";
    }),
  );
  const storage = {
    read: (id) => db.get("profiles", id),
    write: async () => {
      throw new DOMException("Full", "QuotaExceededError");
    },
  };
  const full = await vault("a", password, undefined, storage);
  await assert.rejects(
    full.edit((d) => {
      d.cursor = "lost";
      submit(d, pack, 0, "b", "12");
    }),
  );
  assert.equal(full.state.cursor, "current");
  assert.equal(full.state.history.length, 1);
  assert.equal((await vault("a", password)).state.cursor, "current");
});
test("180 simulated days, encrypted daily checkpoints, 3600 pending events and 36 ordered batches", async () => {
  let v = await vault("long", password, session);
  await v.edit(add);
  const now = Date.now;
  try {
    for (let day = 1; day <= 180; day++) {
      Date.now = () => 1700000000000 + 86400000 * (day === 100 ? 2 : day);
      await v.edit((d) => {
        for (let i = 0; i < 20; i++)
          submit(d, pack, 0, i % 2 ? "a" : "b", i % 2 ? "0" : "12");
      });
    }
  } finally {
    Date.now = now;
  }
  v = await vault("long", password);
  const original = v.state.history.map((h) => h.event.id);
  assert.equal(new Set(original).size, 3600);
  assert.equal(credits(v.state, pack)[0].size, 2);
  let sent = [];
  const sync = engine(v, async (path, input) => {
    if (path === "changes")
      return Response.json({ changes: [], next: "new", more: false });
    assert.equal(input.events.length, 100);
    sent.push(...input.events.map((e) => e.id));
    return Response.json({
      receipts: input.events.map((e) => {
        assert.ok(!("score" in e));
        return { id: e.id, status: "accepted", score: 1 };
      }),
    });
  });
  await Promise.all([sync(), sync()]);
  assert.deepEqual(sent, original);
  assert.equal(v.state.cursor, "new");
  const event = { ...v.state.history[0].event, choice: "14" };
  await v.edit((d) =>
    merge(d, {
      changes: [
        { event, receipt: { id: event.id, status: "accepted", score: 0 } },
      ],
      next: "later",
    }),
  );
  assert.equal(v.state.history[0].status, "conflict");
  assert.equal(v.state.history[0].event.choice, "12");
});
test("signed traversal, bad signature and unsupported reader rejection", async () => {
  const key = await crypto.subtle.generateKey("Ed25519", true, [
    "sign",
    "verify",
  ]);
  const pin = enc(
    new Uint8Array(await crypto.subtle.exportKey("raw", key.publicKey)),
  );
  const m = {
    course: pack.course,
    revision: 1,
    keyId: "pilot",
    schema: 1,
    locale: "en",
    minimumReader: 1,
    units: [{}],
    files: [
      {
        path: "../lesson.txt",
        bytes: 1,
        sha256: "a".repeat(64),
        mime: "text/plain",
        rightsExpiry: 9999999999,
      },
    ],
  };
  async function attempt() {
    const raw = utf(JSON.stringify(m));
    return verify(
      raw,
      enc(
        new Uint8Array(
          await crypto.subtle.sign("Ed25519", key.privateKey, raw),
        ),
      ),
      pin,
      m.course,
    );
  }
  await assert.rejects(attempt());
  m.files[0].path = "lesson.txt";
  await attempt();
  m.minimumReader = 5;
  await assert.rejects(attempt());
  await assert.rejects(verify(utf("{}"), "invalid", pin, m.course));
});
