import { test } from "node:test";
import assert from "node:assert/strict";
import { vault, hash, utf, random, enc } from "../src/vault.ts";
import { bounds } from "../src/reader.ts";
import { pcm } from "../src/packages.ts";
import { engine } from "../src/sync.ts";
import { HTTPError } from "../src/client.ts";
test("encrypted schema v1 survives a failed upgrade then migrates exactly once", async () => {
  const password = "temporary fixture passphrase";
  const id = await hash("migration"),
    salt = random(16),
    iv = random(12);
  const k = await crypto.subtle.importKey(
    "raw",
    utf(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    k,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"],
  );
  const old = {
    schema: 1,
    session: { learnerId: "old" },
    history: [{ status: "pending", event: { id: "saved" } }],
    cursor: "previous",
    courses: {},
    chunks: {},
    positions: {},
    attempts: 0,
    retry: 0,
  };
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: utf(id + ":7") },
    key,
    utf(JSON.stringify(old)),
  );
  let row = {
    id,
    salt: enc(salt),
    iv: enc(iv),
    seq: 7,
    cipher: enc(new Uint8Array(cipher)),
  };
  const storage = {
    read: async () => row,
    write: async () => {
      throw Error("full");
    },
  };
  const open = () => vault("migration", password, undefined, storage);
  await assert.rejects(open(), /full/);
  assert.equal(row.seq, 7);
  storage.write = async (next) => {
    row = next;
  };
  const profile = await open();
  assert.deepEqual(profile.state, { ...old, schema: 2, books: {} });
  assert.deepEqual((await open()).state, profile.state);
  assert.equal(row.seq, 8);
  const sync = engine(profile, async () => {
    throw new HTTPError(429, new Headers({ "Retry-After": "60" }));
  });
  const before = Date.now();
  await assert.rejects(sync());
  assert.ok(profile.state.retry >= before + 60000);
  assert.equal(profile.state.history[0].status, "pending");
});
test("reject excessive program limits and malformed PCM", () => {
  const grid = {
    columns: 4,
    rows: 4,
    maxBlocks: 1,
    commands: [{ direction: "right", repeat: 2 }],
    start: 0,
    goal: 2,
  };
  bounds(grid);
  assert.throws(() => bounds({ ...grid, maxBlocks: 100000 }));
  assert.throws(() =>
    bounds({ ...grid, commands: [{ direction: "right", repeat: -1 }] }),
  );
  assert.throws(() => pcm(new Uint8Array(46)));
});
