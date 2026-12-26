import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { gzipSync } from "node:zlib";
import { vault, dec } from "../src/vault.ts";
import { verify } from "../src/packages.ts";
import { importPractice } from "../src/localPractice.ts";
import { readAsset } from "../src/practiceMedia.ts";
import { pixels, speech } from "../src/preview.ts";
import { signer } from "./practice-fixture.js";
import { previewFixture } from "./preview-fixture.js";

const area = 1024 * 1448;
const frame = Buffer.alloc(192);
frame.set([255, 243, 132, 196]);
const frames = Buffer.concat([frame, frame, frame]); // structural fixture only
test("gray preview exact expansion and MP3 frame limits", async () => {
  for (const n of [area - 1, area + 1])
    await assert.rejects(pixels(new Blob([gzipSync(Buffer.alloc(n))])));
  await assert.rejects(pixels(new Blob(["%PDF-"])));
  speech(frames);
  for (const input of [
    frames.slice(1),
    frames.slice(0, -1),
    Buffer.concat([frames, frame.slice(0, 1)]),
    Buffer.alloc(512),
  ])
    assert.throws(() => speech(input));
  for (const [i, v] of [
    [1, 251],
    [2, 128],
    [3, 0],
  ]) {
    const bad = Buffer.from(frames);
    bad[192 + i] = v;
    assert.throws(() => speech(bad));
  }
});
test("EMA3 signed unit notes and lesson audio cannot cross mappings, scopes or revision boundaries", async () => {
  const s = signer(),
    pass = "synthetic preview test",
    v = await vault("preview", pass, "practice");
  const prepare = (change) =>
    previewFixture(
      s,
      "sample",
      [Buffer.alloc(area), Buffer.alloc(area)],
      frames,
      change,
    );
  const install = (item, bytes = item.bytes) =>
    importPractice(v, new Blob([bytes]), {
      pin: s.pin,
      manifests: [item.digest],
    });
  const valid = prepare();
  await assert.rejects(
    verify(dec(valid.pack.manifest), valid.pack.signature, s.pin, "g2-science"),
  );
  for (const change of [
    (m) => (m.files[1].source = m.files[3].source),
    (m) => (m.files[1].binding = "lesson"),
    (m) => (m.files[1].count = 3),
    (m) => (m.files[1].original = "f".repeat(64)),
    (m) => (m.files[1].clearance = "held"),
    (m) => (m.files[1].rightsExpiry = 5),
    (m) => (m.files[1].page = "read"),
    (m) => (m.files[2].path = "../notes/2.grayz"),
    (m) => (m.files[3].locale = "ps"),
    (m) => (m.files[3].source = m.files[1].source),
    (m) => (m.files[3].mime = "audio/wav"),
    (m) => (m.files[3].binding = "unit"),
    (m) => (m.files[3].official = true),
  ])
    await assert.rejects(install(prepare(change)));
  await assert.rejects(
    install(
      previewFixture(s, "sample", [Buffer.alloc(area)], Buffer.from("ID3")),
    ),
  );
  const wrong = Buffer.from(valid.bytes);
  wrong[3] = 50;
  await assert.rejects(install(valid, wrong));
  const corrupt = Buffer.from(valid.bytes);
  corrupt[corrupt.length - 1] ^= 1;
  await assert.rejects(install(valid, corrupt));
  assert.deepEqual(v.state.books, {});
  await install(valid);
  await assert.rejects(install(valid));
  const b = (await vault("preview", pass)).state.books["g2-science"];
  assert.equal(
    (await readAsset(b.data, b.media, b.media.assets[2])).type,
    "audio/mpeg",
  );
  assert.deepEqual(v.state.history, []);
});
test("five-page import over legacy cap stages one bounded asset at a time", async () => {
  const s = signer(),
    v = await vault("large-preview", "temporary synthetic test", "practice");
  const item = previewFixture(
    s,
    "sample",
    Array.from({ length: 5 }, () => randomBytes(area)),
    Buffer.concat(Array(2500).fill(frames)),
  );
  assert.ok(item.bytes.length > 8 * 1024 * 1024);
  const sizes = [];
  await importPractice(
    v,
    new Blob([item.bytes]),
    { pin: s.pin, manifests: [item.digest] },
    (n) => sizes.push(n),
  );
  assert.equal(sizes.length, 6);
  assert.ok(sizes.every((n, i) => n - (sizes[i - 1] ?? 0) <= 2097152));
});
