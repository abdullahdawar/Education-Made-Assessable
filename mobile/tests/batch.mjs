import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyIndex, checkEntry, holes } from "../src/batch.ts";
import { importPractice } from "../src/localPractice.ts";
import { fixture, hash } from "./batch-fixture.js";
const { index, raw, seal, samples, pins } = fixture("b".repeat(64));
test("one signed 33-entry index, exact allowlist and independent session pins", async () => {
  const signature = seal(raw);
  assert.deepEqual(await verifyIndex(raw, signature, pins), index);
  for (const key of ["digest", "attestation", "device", "pin", "until"])
    await assert.rejects(
      verifyIndex(raw, signature, { ...pins, [key]: "c".repeat(64) }),
    );
  await assert.rejects(verifyIndex(raw, seal("other"), pins));
  for (const change of [
    (e) => e.pop(),
    (e) => e.push(e[0]),
    (e) => e.reverse(),
    (e) => (e[0].course = "g1-islamiyat"),
    (e) => (e[0].course = "g1-computer-science"),
    (e) => (e[0].units = 14),
    (e) => (e[0].count = 385),
    (e) => (e[1].manifest = e[0].manifest),
    (e) => delete e[0].voices,
    (e) => (e[0].credit = true),
  ]) {
    const bad = structuredClone(index);
    change(bad.entries);
    const altered = JSON.stringify(bad);
    await assert.rejects(
      verifyIndex(altered, seal(altered), { ...pins, digest: hash(altered) }),
    );
  }
  assert.deepEqual(holes("g1-urdu", "urdu-12-write-and-share"), [0, 1]);
  assert.deepEqual(holes("g6-urdu", "urdu-12-write-and-share"), []);
});
test("per-course hashes, source order, revision isolation and standard rejection", async () => {
  for (const [course, f] of samples) {
    const e = index.entries.find((e) => e.course === course);
    const validate = (entry, book = f.book, assets = f.assets) =>
      checkEntry(entry, book, assets, f.digest, e.book);
    await validate(e);
    for (const k of ["source", "book", "manifest", "assets", "voices", "gaps"])
      await assert.rejects(validate({ ...e, [k]: hash("bad") }));
    await assert.rejects(validate({ ...e, revision: e.revision - 1 }));
    await assert.rejects(validate(index.entries[0]));
    await assert.rejects(validate(e, f.book, f.assets.slice(1)));
    if (e.units > 1)
      await assert.rejects(
        validate(e, { ...f.book, units: f.book.units.toReversed() }),
      );
    await assert.rejects(
      importPractice({ state: { localOnly: true } }, new Blob([f.bytes]), {
        pin: pins.pin,
        manifests: [f.digest],
      }),
    );
  }
});
