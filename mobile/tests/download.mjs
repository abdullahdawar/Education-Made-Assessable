import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { openDB } from "idb";
import { vault } from "../src/vault.ts";
import { catalog, download, eligible, originOK } from "../src/download.ts";
import { importPractice } from "../src/localPractice.ts";
import { signer } from "./practice-fixture.js";
import { previewFixture } from "./preview-fixture.js";

test("public catalog, range integrity, abort, quota and retry keep prior practice intact", async (t) => {
  const key = signer(),
    prior = key.make(2),
    frame = Buffer.alloc(192);
  frame.set([255, 243, 132, 196]);
  const f = previewFixture(
    key,
    "synthetic",
    [Buffer.alloc(1024 * 1448)],
    Buffer.concat([frame, frame, frame]),
  );
  const policy = { pin: key.pin, manifests: [prior.digest, f.digest] },
    v = await vault("private download", "temporary download pass", "practice");
  await importPractice(v, new Blob([JSON.stringify(prior.pack)]), policy);
  const a = {
    course: "g2-science",
    revision: 4,
    bytes: f.bytes.length,
    expires: Math.floor(Date.now() / 1000) + 200 * 86400,
    manifestSha256: f.digest,
    sha256: createHash("sha256").update(f.bytes).digest("hex"),
  };
  const origin = "https://private.invalid",
    noop = () => {},
    signal = new AbortController().signal;
  for (const bad of [
    "http://localhost",
    "https://u@private.invalid",
    "https://private.invalid/x",
    "https://private.invalid?x",
  ])
    assert.equal(originOK(bad), false);
  for (const row of [
    { expires: 1 },
    { manifestSha256: "a".repeat(64) },
    { revision: 1 },
  ])
    assert.equal(eligible(v, policy, { ...a, ...row }), false);
  const real = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = real;
  });
  let mode = "normal",
    calls = 0,
    rows = [a];
  const reply = (body, status, headers) =>
    new Response(body, { status, headers });
  globalThis.fetch = async (url, req) => {
    calls++;
    if (url.endsWith("catalog")) {
      const raw = JSON.stringify({ courses: rows });
      return reply(raw, 200, {
        "Content-Length": String(raw.length),
        "Content-Type": "application/json",
      });
    }
    const headers = {
      "Content-Type": "application/octet-stream",
      "Accept-Ranges": "bytes",
      ETag: '"' + a.sha256 + '"',
      "Content-Length": String(a.bytes),
    };
    if (req.method === "HEAD") return reply(null, 200, headers);
    headers["Content-Range"] = "bytes 0-" + (a.bytes - 1) + "/" + a.bytes;
    if (mode === "etag") headers.ETag = '"x"';
    if (mode === "offset") headers["Content-Range"] = "bytes 1-2/3";
    if (mode === "tls") throw new TypeError();
    if (mode === "busy" && calls === 2)
      return reply(null, 429, { "Retry-After": "1" });
    if (mode === "interrupted" && calls === 3)
      return reply(f.bytes.subarray(0, 32), 206, headers);
    const payload = Buffer.from(f.bytes);
    if (mode === "tamper") payload[0] ^= 1;
    return reply(
      payload,
      mode === "full" ? 200 : mode === "stale" ? 416 : 206,
      headers,
    );
  };
  const check = () => catalog(v, policy, origin, signal, noop);
  assert.deepEqual(await check(), [a]);
  for (rows of [
    [a, a],
    [{ ...a, course: "../x" }],
    [{ ...a, url: "unknown" }],
    [{ ...a, bytes: 67 * 1048576 }],
  ])
    await assert.rejects(check());
  const install = (item = a) => download(v, policy, origin, item, signal, noop);
  for (mode of ["tamper", "full", "stale", "etag", "offset", "tls"]) {
    calls = 0;
    await assert.rejects(install());
    assert.equal(calls, 2);
    assert.equal(v.state.books[a.course].digest, prior.digest);
  }
  mode = "normal";
  await assert.rejects(install({ ...a, revision: 5 }));
  const db = await openDB("ema-partials", 1);
  assert.equal(await db.count("parts"), 0);
  const op = new AbortController();
  await assert.rejects(
    download(v, policy, origin, a, op.signal, (s) => {
      if (s.includes("media bytes")) op.abort();
    }),
  );
  assert.equal(v.state.books[a.course].digest, prior.digest);
  const id = v.state.transfer.slot + "/" + a.sha256 + "/0";
  const row = await db.get("parts", id);
  new Uint8Array(row.cipher)[0] ^= 1;
  await db.put("parts", row, id);
  await assert.rejects(install());
  assert.equal(await db.count("parts"), 0);
  const put = IDBObjectStore.prototype.put;
  try {
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "parts")
        throw new DOMException("storage", "QuotaExceededError");
      return put.apply(this, args);
    };
    await assert.rejects(install(), { name: "QuotaExceededError" });
  } finally {
    IDBObjectStore.prototype.put = put;
  }
  assert.equal(v.state.books[a.course].digest, prior.digest);
  calls = 0;
  mode = "busy";
  const started = Date.now();
  await download(v, policy, origin, a, signal, (s) => {
    if (s.includes("Service busy")) mode = "interrupted";
  });
  assert.ok(Date.now() - started >= 1000);
  assert.equal(calls, 4);
  assert.equal(v.state.books[a.course].digest, f.digest);
  assert.equal(await db.count("parts"), 0);
  assert.deepEqual(v.state.history, []);
  db.close();
});
