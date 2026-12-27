import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { openDB } from "idb";
import { vault } from "../src/vault.ts";
import { importPractice } from "../src/localPractice.ts";
import { readAsset } from "../src/practiceMedia.ts";
import { signer } from "./practice-fixture.js";
import { studyFixture } from "./study-fixture.js";
test("EMA5 signed picture and worksheet dependencies reject invalid associations and bytes", async () => {
  const key = signer(),
    pass = "synthetic study profile",
    v = await vault("study", pass, "practice");
  const make = (mutate, revision = 7) =>
    studyFixture(key, {
      original: "QA",
      pages: [Buffer.alloc(1024 * 1448)],
      mutate,
      revision,
    });
  const add = (f, bytes = f.bytes) =>
    importPractice(v, new Blob([bytes]), {
      pin: key.pin,
      manifests: [f.digest],
    });
  const initial = make(undefined, 6);
  await add(initial);
  const good = make();
  for (const change of [
    (b, a) => (a[0].unit = "wrong"),
    (b, a) => (a[0].source = "a".repeat(64)),
    (b, a) => (a[0].original = "b".repeat(64)),
    (b, a) => (a[0].path = "../plant.rgbz"),
    (b, a) => (a[0].clearance = "held"),
    (b, a) => (a[1].rightsExpiry = 1),
    (b, a) => (a[1].page = "missing"),
    (b, a) => (a[1].number = 2),
    (b, a) => (a[1].locale = "ps"),
    (b, a) => (a[1].mime = "application/pdf"),
    (b, a) => (a[1].resourceId = "homework-2"),
    (b, a) => (a[0].mime = "image/svg+xml"),
    (b, a) => (a[0].onclick = "bad"),
    (b, a, f) => {
      a.shift();
      f.shift();
    },
    (b, a, f) => {
      a.pop();
      f.pop();
    },
    (b, a, f) => (f[0] = Buffer.from("<svg onload='bad()'/>")),
    (b, a, f) => (f[1] = Buffer.from("%PDF-1.7")),
    (b, a, f) => (f[0] = gzipSync(Buffer.alloc(768 * 432 * 3 + 1))),
    (b) => (b.units[0].study.illustration.alt.en = " "),
    (b) => (b.units[0].practice[0].resourceId = "other"),
    (b) => (b.units[0].practice[0].answer = "private"),
    (b, a, f, m) => m.units[0].forms.push({ id: "held" }),
    (b, a, f, m) => (b.course = m.course = "g2-english"),
    (b, a, f, m) => (m.scope = "public-practice-media-v4"),
  ])
    await assert.rejects(add(make(change)));
  const damaged = Buffer.from(good.bytes);
  damaged[damaged.length - 1] ^= 1;
  await assert.rejects(add(good, damaged));
  assert.equal(v.state.books["g2-science"].digest, initial.digest);
  await add(good);
  await assert.rejects(add(initial));
  const again = await vault("study", pass);
  const { data, media } = again.state.books["g2-science"];
  const db = await openDB("ema-practice-media", 1);
  for (const a of media.assets) {
    await readAsset(data, media, a);
    await db.delete("assets", media.id + "/" + a.path);
    await assert.rejects(readAsset(data, media, a));
  }
  db.close();
  assert.deepEqual(again.state.history, []);
});
