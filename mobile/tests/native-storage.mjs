import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { openNativeStorage, vault } from "../src/vault.ts";

// The real plugin JS adapter runs against a simulated single-WebView bridge.
// Both native plugins keep a name registry independent of JS module lifetime.
function bridgeFor(db) {
  let active = false;
  return {
    async checkConnectionsConsistency({ dbNames, openModes }) {
      assert.deepEqual([dbNames, openModes], [[], []]);
      active = false;
      return { result: false };
    },
    async createConnection({ database, readonly }) {
      assert.equal(database, "ema_integrated");
      assert.equal(readonly, false);
      if (active) throw Error("Connection ema_integrated already exists");
      active = true;
    },
    async open() {
      assert.ok(active);
    },
    async execute({ statements }) {
      db.exec(statements);
    },
    async query({ statement, values }) {
      return { values: db.prepare(statement).all(...values) };
    },
    async run({ statement, values }) {
      return { changes: db.prepare(statement).run(...values) };
    },
  };
}
test("simulated retained bridge after Lock reopens the encrypted profile without losing pending work", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const bridge = bridgeFor(db);
  const open = async (create) =>
    vault(
      "test-local",
      "synthetic local passphrase",
      create,
      await openNativeStorage(bridge),
    );
  const first = await open(async () => ({ learnerId: "fixture" }));
  await first.edit((d) => {
    d.history.push({
      event: { id: "pending-synthetic" },
      status: "pending",
      score: 0,
    });
    d.retry = 123456;
    d.language = "ur";
  });
  const row = db.prepare("SELECT body FROM profiles").get().body;
  assert.ok(!row.includes("pending-synthetic"));
  const next = await open();
  assert.deepEqual(next.state, first.state);
  await next.edit((d) => {
    d.language = "ps";
  });
  await assert.rejects(
    first.edit((d) => {
      d.language = "en";
    }),
  );
  const last = await open();
  assert.equal(last.state.language, "ps");
  assert.equal(last.state.history.length, 1);
  assert.equal(last.state.retry, 123456);
});
test("bridge reconciliation failure prevents a second open", async () => {
  let created = false;
  await assert.rejects(
    openNativeStorage({
      async checkConnectionsConsistency() {
        throw Error("bridge unavailable");
      },
      async createConnection() {
        created = true;
      },
    }),
    /bridge unavailable/,
  );
  assert.equal(created, false);
});

test("failed native open is shared in flight, then retried on next profile attempt", async (t) => {
  const { Capacitor } = await import("@capacitor/core");
  const { SQLiteConnection } = await import("@capacitor-community/sqlite");
  t.mock.method(Capacitor, "isNativePlatform", () => true);
  let checks = 0;
  t.mock.method(
    SQLiteConnection.prototype,
    "checkConnectionsConsistency",
    async () => {
      checks++;
      throw Error("bridge unavailable");
    },
  );
  const open = () =>
    assert.rejects(
      vault("private-test", "synthetic test profile"),
      /bridge unavailable/,
    );
  await Promise.all([open(), open()]);
  assert.equal(checks, 1);
  await open();
  assert.equal(checks, 2);
});

test("practice-only signed reader reopens through SQLite without a school session", async (t) => {
  const { signer } = await import("./practice-fixture.js");
  const { importPractice } = await import("../src/localPractice.ts");
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const bridge = bridgeFor(db),
    s = signer(),
    item = s.make();
  const open = async (create) =>
    vault(
      "native-practice",
      "private temporary phrase",
      create,
      await openNativeStorage(bridge),
    );
  const v = await open("practice");
  await importPractice(v, new Blob([JSON.stringify(item.pack)]), {
    pin: s.pin,
    manifests: [item.digest],
  });
  await v.edit((d) => {
    d.bookmarks = { "g2-science": "leaves" };
    d.language = "ur";
  });
  assert.ok(
    !db.prepare("SELECT body FROM profiles").get().body.includes("Garden lab"),
  );
  const next = await open();
  assert.equal(next.state.localOnly, true);
  assert.equal(next.state.books["g2-science"].data.title, "Garden lab");
  assert.equal(next.state.bookmarks["g2-science"], "leaves");
  assert.equal(next.state.language, "ur");
  assert.equal(next.state.session.accessToken, "");
  assert.deepEqual(next.state.history, []);
});
