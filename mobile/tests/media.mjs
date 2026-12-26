import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDB } from "idb";
import { vault } from "../src/vault.ts";
import { readAsset } from "../src/practiceMedia.ts";
import { importPractice, removePractice } from "../src/localPractice.ts";
import { mediaFixture } from "./media-fixture.js";
import { signer } from "./practice-fixture.js";
test("signed media isolation, strict admission, missing bytes, replacement and rollback floor", async () => {
  const s = signer(),
    wav = Buffer.from(
      "524946462600000057415645666d74201000000001000100401f0000803e00000200100064617461020000000000",
      "hex",
    );
  const pass = "temporary synthetic phrase",
    v = await vault("media", pass, "practice"),
    course = "g2-science";
  const add = (i, bytes = i.bytes) =>
    importPractice(v, new Blob([bytes]), { pin: s.pin, manifests: [i.digest] });
  const good = mediaFixture(s, wav);
  await add(good);
  const old = v.state.books[course];
  for (const change of [
    (a) => (a.mime = "application/pdf"),
    (a) => (a.path = "../en.wav"),
    (a) => (a.path = "media/seeds/read/en.pdf"),
    (a) => (a.source = "x"),
    (a) => (a.clearance = "held"),
    (a) => (a.rightsExpiry = 1),
    (a) => (a.unit = "leaves"),
    (a) => (a.page = "absent"),
    (a) => (a.answer = true),
  ]) {
    await assert.rejects(add(mediaFixture(s, wav, change, 4)));
  }
  await assert.rejects(add(mediaFixture(s, Buffer.alloc(46), undefined, 4)));
  const newer = mediaFixture(s, wav, undefined, 4);
  await assert.rejects(add(newer, newer.bytes.subarray(0, -1)));
  const corrupt = Buffer.from(newer.bytes);
  corrupt[corrupt.length - 1] ^= 1;
  await assert.rejects(add(newer, corrupt));
  const again = (await vault("media", pass)).state.books[course];
  assert.equal(again.digest, old.digest);
  const read = (b, i) => readAsset(b.data, b.media, b.media.assets[i]);
  assert.equal((await read(again, 1)).size, wav.length);
  await assert.rejects(
    read({ ...again, media: { ...again.media, key: "A".repeat(43) } }, 0),
  );
  await add(newer);
  await assert.rejects(read(old, 0));
  const current = v.state.books[course];
  const db = await openDB("ema-practice-media", 1);
  const id = current.media.id + "/" + current.media.assets[0].path;
  const row = await db.get("assets", id);
  new Uint8Array(row.cipher)[0] ^= 1;
  await db.put("assets", row, id);
  await assert.rejects(read(current, 0));
  await db.delete("assets", id);
  await assert.rejects(read(current, 0));
  await removePractice(v, course, current.digest);
  await assert.rejects(read(current, 1));
  await assert.rejects(add(good));
  await add(newer);
  assert.deepEqual(v.state.history, []);
  db.close();
});
