import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDB } from "idb";
import { enc, hash, random } from "../src/vault.ts";
import {
  enabled,
  installExtra,
  validate,
  stagePages,
  discardExtra,
  pageBlob,
} from "../src/sidecar.ts";
const device = "1".repeat(64),
  base = "2".repeat(64),
  course = "g2-science",
  until = Math.floor(Date.now() / 1000) + 300;
const b = {
  course,
  units: [
    {
      id: "animal",
      pages: [{ id: "observe", body: {}, hashes: { en: base } }],
    },
  ],
};
const bytes = new Uint8Array(40);
const view = new DataView(bytes.buffer);
for (const [offset, n] of [
  [0, 0x89504e47],
  [4, 0x0d0a1a0a],
  [12, 0x49484452],
  [16, 1024],
  [20, 1448],
])
  view.setUint32(offset, n);
const pic = { bytes: bytes.length, sha: await hash(bytes) };
const h = {
  scope: "founder-urdu-pages-v1",
  device,
  until,
  course,
  base,
  revision: 1,
  locale: "ur",
  units: [
    {
      id: "animal",
      manifest: base,
      title: "نام",
      lessons: [{ id: "observe", body: "متن", label: "نام", en: base }],
      files: Array.from({ length: 8 }, (_, i) => ({
        id: i ? "homework-" + i : "notes",
        original: base,
        images: [{ ...pic }],
      })),
    },
  ],
};
const pair = { course, base, target: device, bytes: 320 };
test("written-only migration rejects wrong scope, base, lesson, locale, audio, missing parts and expiry", async () => {
  assert(!enabled);
  await assert.rejects(
    installExtra(
      {},
      new File([], "a.urp"),
      new AbortController().signal,
      () => {},
    ),
  );
  assert.equal(validate(h, b, pair, device, until).length, 8);
  for (const change of [
    (p) => (p.base = device),
    (p) => (p.device = base),
    (p) => (p.course = "g4-mathematics"),
    (p) => (p.revision = 0),
    (p) => (p.locale = "ps"),
    (p) => (p.scope = "public"),
    (p) => p.units[0].files.pop(),
    (p) => (p.units[0].files[1].id = "homework-2"),
    (p) => (p.units[0].lessons[0].en = device),
    (p) => (p.units[0].audio = []),
    (p) => (p.units[0].files[0].images[0].bytes = 2097153),
  ]) {
    const p = structuredClone(h);
    change(p);
    assert.throws(() => validate(p, b, pair, device, until));
  }
  assert.throws(() => validate({ ...h, until: 1 }, b, pair, device, 1));
});
test("staging interruption, exhausted quota and bad hash remove only the new ciphertext", async (t) => {
  const e = () => ({
    id: enc(random(24)),
    key: enc(random(32)),
    header: h,
    target: device,
  });
  const images = validate(h, b, pair, device, until),
    file = new Blob(images.map(() => bytes));
  const active = e(),
    signal = new AbortController().signal;
  await stagePages(active, file, 0, images, signal, () => {});
  const db = await openDB("ema-practice-media", 1);
  const count = () => db.count("assets");
  assert.equal(await count(), 8);
  const op = new AbortController();
  await assert.rejects(
    stagePages(e(), file, 0, images, op.signal, () => op.abort()),
  );
  assert.equal(await count(), 8);
  const bad = structuredClone(images);
  bad.at(-1).sha = device;
  await assert.rejects(stagePages(e(), file, 0, bad, signal, () => {}));
  assert.equal(await count(), 8);
  await assert.rejects(
    stagePages(e(), file.slice(0, -1), 0, images, signal, () => {}),
  );
  const put = IDBObjectStore.prototype.put;
  let writes = 0;
  const mock = t.mock.method(
    IDBObjectStore.prototype,
    "put",
    function (...args) {
      if (++writes === 3) throw new DOMException("full", "QuotaExceededError");
      return put.apply(this, args);
    },
  );
  await assert.rejects(stagePages(e(), file, 0, images, signal, () => {}));
  mock.mock.restore();
  assert.equal(writes, 3);
  assert.equal(await count(), 8);
  assert.equal((await pageBlob(active, images[0])).size, 40);
  await discardExtra(active);
  assert.equal(await count(), 0);
  db.close();
});
