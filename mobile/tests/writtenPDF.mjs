import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDB } from "idb";
import { hash, enc, random } from "../src/vault.ts";
import {
  writtenPDF,
  saveWrittenFile,
  readWrittenFile,
} from "../src/writtenPDF.ts";
import { discardExtra } from "../src/sidecar.ts";
import { removePractice } from "../src/localPractice.ts";
test("private exact originals survive interruption and quota, stay isolated and retire with the target", async () => {
  assert.equal(writtenPDF, undefined);
  const raw = new TextEncoder().encode("%PDF-1.4\nexample\n%%EOF"),
    digest = await hash(raw);
  const doc = { id: "notes", original: digest, images: Array(8).fill({}) };
  const entry = {
    unit: "m",
    doc,
    e: {
      id: enc(random(24)),
      key: enc(random(32)),
      target: "a".repeat(64),
      header: {
        course: "g5-science",
        device: "one",
        base: "b".repeat(64),
        revision: 1,
        locale: "ur",
        until: Date.now() / 1000 + 3500,
        units: [{ id: "m", files: [doc] }],
      },
    },
  };
  const sizes = new Map([[digest, raw.length]]);
  const file = (data = raw) =>
    new File([data], "notes.pdf", { type: "application/pdf" });
  const save = (x = entry, f = file(), guard = () => {}) =>
    saveWrittenFile(f, new Map([[digest, x]]), sizes, guard);
  await save();
  const other = structuredClone(entry);
  other.e.id = enc(random(24));
  other.e.key = enc(random(32));
  await save(other);
  for (const mutate of [
    (x) => (x.e.id = "other"),
    (x) => (x.e.key = enc(random(32))),
    (x) => (x.e.target = "c".repeat(64)),
    (x) => (x.e.header.device = "other"),
    (x) => (x.e.header.course = "g1-mathematics"),
    (x) => (x.e.header.base = "stale"),
    (x) => (x.e.header.until = 1),
    (x) => (x.doc.id = "homework-1"),
    (x) => (x.unit = "wrong"),
    (x) => x.doc.images.pop(),
  ]) {
    const x = structuredClone(entry);
    mutate(x);
    await assert.rejects(readWrittenFile(x));
  }
  for (const f of [
    new File([raw], "notes.pdf", { type: "text/plain" }),
    new File([raw], "notes.html", { type: "application/pdf" }),
  ])
    await assert.rejects(save(entry, f));
  await assert.rejects(saveWrittenFile(file(), new Map(), sizes, () => {}));
  const invalid = structuredClone(entry);
  invalid.doc.images.push({});
  await assert.rejects(save(invalid));
  const selected = new Map([[digest, entry]]);
  await saveWrittenFile(file(), selected, sizes, () => {});
  await assert.rejects(saveWrittenFile(file(), selected, sizes, () => {}));
  let calls = 0;
  await assert.rejects(
    save(entry, file(), () => {
      if (++calls === 2) throw new DOMException("stop", "AbortError");
    }),
    { name: "AbortError" },
  );
  assert.equal(calls, 2);
  const wrong = raw.slice();
  wrong[10] ^= 1;
  await assert.rejects(save(entry, file(wrong)));
  await assert.rejects(save(entry, file(new Uint8Array(98818))));
  sizes.set(digest, raw.length + 1);
  await assert.rejects(save());
  sizes.set(digest, raw.length);
  const put = IDBObjectStore.prototype.put;
  try {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    await assert.rejects(save(), { name: "QuotaExceededError" });
  } finally {
    IDBObjectStore.prototype.put = put;
  }
  assert.deepEqual(await readWrittenFile(entry), raw);
  const state = {
    localOnly: true,
    books: {
      "g5-science": { digest: "old", data: { revision: 1 }, extra: entry.e },
    },
  };
  await removePractice({ edit: async (fn) => fn(state) }, "g5-science", "old");
  assert(!state.pendingPages);
  await assert.rejects(readWrittenFile(entry));
  assert.deepEqual(await readWrittenFile(other), raw);
  // Simulate a stopped cleanup after committing the encrypted vault pointer.
  // Only this retired target is eligible for the existing unlock recovery.
  const retired = structuredClone(entry);
  retired.e.id = enc(random(24));
  retired.e.key = enc(random(32));
  await save(retired);
  state.books["g5-science"] = {
    digest: "new",
    data: { revision: 2 },
    extra: retired.e,
  };
  const del = IDBObjectStore.prototype.delete;
  try {
    IDBObjectStore.prototype.delete = () => {
      throw new Error("interrupted");
    };
    await removePractice(
      { edit: async (fn) => fn(state) },
      "g5-science",
      "new",
    );
  } finally {
    IDBObjectStore.prototype.delete = del;
  }
  assert.deepEqual(state.pendingPages, {
    id: retired.e.id,
    target: retired.e.target,
  });
  assert.equal(state.books["g5-science"], undefined);
  await discardExtra(state.pendingPages);
  await assert.rejects(readWrittenFile(retired));
  assert.deepEqual(await readWrittenFile(other), raw);
  const db = await openDB("ema-practice-media", 1);
  const [k] = await db.getAllKeys("assets"),
    r = await db.get("assets", k);
  new Uint8Array(r.cipher)[0] ^= 1;
  await db.put("assets", r, k);
  await assert.rejects(readWrittenFile(other));
  await discardExtra(other.e);
  assert.equal(await db.count("assets"), 0);
  db.close();
});
