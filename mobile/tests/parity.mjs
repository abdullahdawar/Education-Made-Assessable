import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDB } from "idb";
import { vault, enc, random } from "../src/vault.ts";
import { client } from "../src/client.ts";
import { response, checkForm, checkRound, position } from "../src/rounds.ts";
import { pack } from "../src/course.ts";

test("ordered practice retains repeated selections and rejects incomplete or oversized responses", () => {
  const t = { en: "Test" };
  const r = {
    id: "example",
    prompt: t,
    hint: t,
    explain: t,
    tiles: [t, t],
    take: 2,
    solution: [1, 1],
  };
  checkRound(r);
  checkForm(r, ["0.0", "0.1", "1.0", "1.1"], "1.1");
  assert.equal(response(r, [1, 0]), "1.0");
  assert.throws(() => response(r, [1]));
  assert.throws(() => checkForm(r, ["1.1"], "1.1"));
  assert.throws(() => checkRound({ ...r, take: 50 }));
  assert.equal(
    position({ start: 2, blocked: 0, moves: ["up", "right"] }, [0, 1]),
    3,
  );
});
const pass = "temporary local test profile";
test("library ciphertext stays fixed on progress edits and tampering fails closed", async () => {
  const v = await vault("library", pass, async () => ({ learnerId: "test" }));
  await v.edit((d) => {
    d.courses[pack.course] = [{ data: pack, digest: "fixture", files: {} }];
  });
  const db = await openDB("ema-integrated", 1);
  const library = (await db.getAll("profiles")).find((r) =>
    r.id.endsWith(".library"),
  );
  await v.edit((d) => {
    d.language = "ps";
  });
  assert.deepEqual(await db.get("profiles", library.id), library);
  assert.equal((await vault("library", pass)).state.language, "ps");
  await db.put("profiles", { ...library, seq: library.seq + 1 });
  await assert.rejects(vault("library", pass));
});
test("restart after lost committed rotation uses the saved device binding", async (t) => {
  const pair = await crypto.subtle.generateKey("Ed25519", true, [
    "sign",
    "verify",
  ]);
  const key = enc(
    new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey)),
  );
  const session = {
    key,
    learnerId: "fixture",
    deviceId: "device",
    accessToken: enc(random(32)),
    refreshToken: enc(random(32)),
  };
  const v = await vault("rotation", pass, async () => session);
  const prev = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = prev;
    delete globalThis.location;
  });
  globalThis.location = { protocol: "https:" };
  const denied = () => new Response(null, { status: 401 });
  let calls = 0;
  globalThis.fetch = async (path, opts) => {
    if (path.endsWith("/changes"))
      return calls === 3 ? Response.json({}) : denied();
    const body = JSON.parse(opts.body);
    calls++;
    if (calls === 1) {
      assert.equal((await vault("rotation", pass)).state.rotating, true);
      return new Response(null, { status: 503 });
    }
    if (calls === 2) {
      assert.ok(body.proof && !body.recoveryProof);
      return denied();
    }
    assert.ok(body.recoveryProof && !body.proof);
    return Response.json({
      ...session,
      accessToken: "new",
      refreshToken: "rotated",
    });
  };
  await assert.rejects(client(v).api("changes"));
  const reopened = await vault("rotation", pass);
  await client(reopened).api("changes");
  assert.equal(reopened.state.rotating, undefined);
  assert.equal(
    (await vault("rotation", pass)).state.session.refreshToken,
    "rotated",
  );
});

test("profile encoding remains unpadded base64url across block boundaries", () => {
  for (const size of [0, 1, 2, 3, 4, 255, 256, 8191, 8192, 8193, 1048577]) {
    const bytes = Uint8Array.from({ length: size }, (_, i) => i % 256);
    assert.equal(enc(bytes), Buffer.from(bytes).toString("base64url"));
  }
});

test("aborting after staging the library preserves both old rows and pending responses", async () => {
  const v = await vault("interrupted", pass, async () => ({
    learnerId: "fixture",
  }));
  await v.edit((d) => {
    d.courses[pack.course] = [{ data: pack, digest: "old", files: {} }];
    d.activities = { "g1-mathematics:1:counting": [1, 2] };
    d.reviews = [
      {
        id: "local",
        course: pack.course,
        unit: "names",
        check: 0,
        revision: 1,
        language: "en",
        response: "Kept locally",
        status: "pending-review",
      },
    ];
  });
  const db = await openDB("ema-integrated", 1);
  const interrupted = await vault("interrupted", pass, undefined, {
    split: true,
    read: (id) => db.get("profiles", id),
    async write(row, library) {
      assert.ok(library);
      const tx = db.transaction("profiles", "readwrite");
      await tx.store.put(library);
      tx.abort();
      await tx.done;
    },
  });
  await assert.rejects(
    interrupted.edit((d) => {
      d.courses[pack.course][0].digest = "changed";
      d.reviews = [];
    }),
    { name: "AbortError" },
  );
  const reopened = await vault("interrupted", pass);
  assert.deepEqual(reopened.state, v.state);
  assert.equal(reopened.state.history.length, 0);
  assert.doesNotMatch(
    JSON.stringify(await db.getAll("profiles")),
    /Kept locally/,
  );
});

test("ordered and binary practice preserve versioned choices and two distinct credits", async () => {
  const { credits, submit } = await import("../src/sync.ts");
  const course = structuredClone(pack);
  const forms = course.units[0].forms;
  Object.assign(forms[0], {
    choices: ["0.1", "1.0"],
    correct: "1.0",
    version: 3,
  });
  Object.assign(forms[1], {
    choices: ["true", "false"],
    correct: "false",
    version: 2,
  });
  const state = {
    courses: { [course.course]: [{ data: course }] },
    history: [],
  };
  assert.equal(submit(state, course, 0, "a", "0.1"), 0);
  assert.equal(submit(state, course, 0, "a", "1.0"), 1);
  assert.throws(() => submit(state, course, 1, "a", "16"));
  assert.throws(() => submit(state, course, 0, "b", "TRUE"));
  assert.equal(submit(state, course, 0, "b", "false"), 1);
  assert.equal(credits(state, course)[0].size, 2);
  assert.deepEqual(
    state.history.map((h) => [h.event.version, h.event.choice]),
    [
      [3, "0.1"],
      [3, "1.0"],
      [2, "false"],
    ],
  );
});

test("reader practice validates Urdu fields and keeps the graded reader limits", async () => {
  const { checkBook } = await import("../src/reader.ts");
  const { hash } = await import("../src/vault.ts");
  const label = { ur: "سبق" };
  const round = {
    id: "one",
    tiles: [label, label],
    take: 2,
    solution: [1, 0],
    prompt: label,
    hint: label,
    explain: label,
  };
  const unit = {
    id: "example",
    label,
    programs: [],
    pages: [
      { id: "page", label, body: label, hashes: { ur: await hash(label.ur) } },
    ],
    practice: [round],
  };
  const book = { mode: "reader", title: "Example", units: [unit] };
  await checkBook(book);
  assert.throws(() => checkRound(round));
  for (const bad of [
    { hint: { en: "missing" } },
    { solution: [2, 1] },
    { take: 5 },
    { grid: {} },
    { tiles: Array(7).fill(label) },
  ]) {
    unit.practice = [{ ...round, ...bad }];
    await assert.rejects(checkBook(book));
  }
  unit.practice = [round, round];
  await assert.rejects(checkBook(book));
});

test("six tiles and four picks stay local to reader practice", async () => {
  const { checkReaderRound } = await import("../src/rounds.ts");
  const t = { en: "Example" };
  const r = {
    id: "local",
    prompt: t,
    hint: t,
    explain: t,
    tiles: Array(6).fill(t),
    take: 4,
    solution: [0, 3, 2, 5],
  };
  checkReaderRound(r, "en");
  assert.throws(() => checkRound(r));
  assert.throws(() => checkReaderRound(r, "ps"));
  for (const change of [
    { tiles: Array(5).fill(t), solution: [0, 1, 2, 3] },
    { tiles: Array(7).fill(t) },
    { take: 5, solution: [0, 1, 2, 3, 4] },
    { grid: {} },
    { solution: [0, 1, 2, 6] },
  ]) {
    assert.throws(() => checkReaderRound({ ...r, ...change }, "en"));
  }
});

test("five picks require a specific Grade 2 Urdu reader slot", async () => {
  const { checkReaderRound } = await import("../src/rounds.ts");
  const text = { ur: "سبق" };
  const sample = {
    id: "round-5",
    prompt: text,
    hint: text,
    explain: text,
    tiles: Array(6).fill(text),
    take: 5,
    solution: [0, 1, 0, 3, 5],
  };
  const validate = (round, unit = "urdu2-joining") =>
    checkReaderRound(round, "ur", "g2-urdu", unit);
  validate(sample);
  const seven = { ...sample, tiles: Array(7).fill(text) };
  validate(seven, "urdu2-punctuation");
  validate({ ...seven, id: "round-7" });
  assert.throws(() => checkRound(sample, "ur"));
  assert.throws(() => checkRound(seven, "ur"));
  assert.throws(() => checkReaderRound(sample, "ur", "g3-urdu", "urdu2-joining"));
  assert.throws(() => validate(sample, "urdu2-punctuation"));
  assert.throws(() => validate(seven));
  for (const change of [
    { grid: {} },
    { id: "round-6" },
    { solution: [0, 1, 0, 3, 6] },
    { take: 6, solution: [0, 1, 0, 3, 5, 2] },
  ]) {
    assert.throws(() => validate({ ...sample, ...change }));
  }
});
