import "fake-indexeddb/auto";
import { build } from "vite";
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDB } from "idb";
import { enc, hash, random } from "../src/vault.ts";
import { readOriginal, writeOriginal, discard } from "../src/practiceMedia.ts";
import {
  eligiblePDF,
  originalBridge,
  acceptOriginal,
} from "../src/originalPDF.ts";
test("originals require exact file, held/foreign locales stay excluded, encrypted writes survive quota failure", async () => {
  assert.equal(originalBridge, undefined);
  const raw = new TextEncoder().encode(
    "%PDF-1.4\nsynthetic local check\n%%EOF",
  );
  const digest = await hash(raw),
    a = {
      original: digest,
      number: 1,
      locale: "ur",
      binding: "unit",
      clearance: "founder-device",
      rightsExpiry: Date.now() / 1000 + 200,
    };
  const m = { id: enc(random(24)), key: enc(random(32)), assets: [a] };
  const map = new Map([[digest, { media: m, asset: a }]]);
  const file = (data = raw, type = "application/pdf", name = "notes.pdf") =>
    new File([data], name, { type });
  const end = a.rightsExpiry - 1;
  assert(eligiblePDF("g2-urdu", a));
  assert(!eligiblePDF("g1-urdu", a));
  assert(!eligiblePDF("g2-islamiyat", a));
  assert(!eligiblePDF("g2-urdu", { ...a, locale: "ps" }));
  assert.equal((await acceptOriginal(file(), map, end)).digest, digest);
  const other = raw.slice();
  other[10] ^= 1;
  for (const bad of [
    file(other),
    file(raw, "text/html"),
    file(raw, "application/pdf", "note.html"),
    file(raw.slice(0, -1)),
    file(new Uint8Array(99000)),
  ])
    await assert.rejects(acceptOriginal(bad, map, end));
  await assert.rejects(acceptOriginal(file(), map, 1));
  await assert.rejects(acceptOriginal(file(), new Map(), end));
  await writeOriginal(m, a, raw);
  await assert.rejects(writeOriginal(m, a, other));
  assert.deepEqual(await readOriginal(m, a), raw);
  await assert.rejects(readOriginal({ ...m, key: enc(random(32)) }, a));
  await assert.rejects(readOriginal({ ...m, id: "other" }, a));
  const db = await openDB("ema-practice-media", 1);
  const put = IDBObjectStore.prototype.put;
  try {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    await assert.rejects(writeOriginal(m, a, raw), {
      name: "QuotaExceededError",
    });
  } finally {
    IDBObjectStore.prototype.put = put;
  }
  assert.deepEqual(await readOriginal(m, a), raw);
  const [key] = await db.getAllKeys("assets");
  const row = await db.get("assets", key);
  assert.equal(row.cipher.byteLength, raw.length + 16);
  new Uint8Array(row.cipher)[0] ^= 1;
  await db.put("assets", row, key);
  await assert.rejects(readOriginal(m, a));
  // Ordinary cleanup cannot touch private originals. Exercise the actual
  // private build against the same encrypted row, without any device pins.
  await discard(m);
  assert.equal(await db.count("assets"), 1);
  const [{ output }] = await build({
    configFile: false,
    envFile: false,
    mode: "founder-batch",
    logLevel: "silent",
    build: {
      write: false,
      lib: { entry: "src/practiceMedia.ts", formats: ["es"] },
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  });
  const code = Buffer.from(output[0].code).toString("base64");
  const privateMedia = await import("data:text/javascript;base64," + code);
  await privateMedia.discard(m);
  assert.equal(await db.count("assets"), 0);
  db.close();
});
