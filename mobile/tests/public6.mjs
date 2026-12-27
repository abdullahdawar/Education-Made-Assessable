import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { signer } from "./practice-fixture.js";
import { garden6 } from "./public6-fixture.js";
import { vault } from "../src/vault.ts";
import { importPractice, removePractice } from "../src/localPractice.ts";
import { configure6, matches } from "../src/public6.ts";
import { catalog, download, eligible } from "../src/download.ts";
const key = signer(),
  origin = "https://practice.invalid",
  id = "g5-science",
  pass = "synthetic only pass",
  base = garden6(key, id),
  a = base.offer;
const config = (items, pin = key.pin, url = origin) =>
  configure6(url, pin, JSON.stringify(items));
const p = config([a]),
  signal = new AbortController().signal;
const add = (v, f, policy = config([f.offer]), bytes = f.bytes) =>
  importPractice(v, new Blob([bytes]), policy, undefined, {
    offer: f.offer,
    signal,
  });
test("EMA6 default, mixed identities, invalid origins and excluded courses stay locked", () => {
  assert.equal(configure6(), undefined);
  for (const item of [
    configure6(origin, key.pin),
    configure6(origin, key.pin, JSON.stringify([a]), key.pin),
    configure6(origin, key.pin, JSON.stringify([a]), "", true),
    config([]),
    config([a, a]),
    config([a], "A".repeat(43)),
    ...["http://localhost", "https://a/", "https://u@host", "https://a?b"].map(
      (o) => config([a], key.pin, o),
    ),
    ...[
      "g1-mathematics",
      "g3-islamiyat",
      "g1-computer-science",
      "g9-science",
    ].map((course) => config([{ ...a, course }])),
  ])
    assert.deepEqual(item, { pin: "", manifests: [] });
});
test("EMA6 matches all six exact fields before package requests", async (t) => {
  const v = await vault("catalog6", pass, "practice");
  let body;
  const orig = globalThis.fetch;
  t.after(() => (globalThis.fetch = orig));
  globalThis.fetch = async (url) => {
    assert.equal(url, origin + "/practice/v1/catalog");
    return new Response(body, {
      headers: {
        "Content-Length": String(body.length),
        "Content-Type": "application/json",
      },
    });
  };
  const list = () => catalog(v, p, origin, signal, () => {});
  body = JSON.stringify({ courses: [a] });
  assert.deepEqual(await list(), [a]);
  for (const bad of [
    { course: "g4-science" },
    { revision: 3 },
    { expires: a.expires + 1 },
    { bytes: a.bytes + 1 },
    { sha256: "a".repeat(64) },
    { manifestSha256: "0".repeat(64) },
  ]) {
    const item = { ...a, ...bad };
    body = JSON.stringify({ courses: [item] });
    assert(!matches(p.public6, item));
    await assert.rejects(list());
    await assert.rejects(download(v, p, origin, item, signal, () => {}));
  }
  await assert.rejects(
    download(v, p, "https://other.invalid", a, signal, () => {}),
  );
});
test("EMA6 authenticated activation, failed updates, revision floor and removal survive cold reopen", async () => {
  let v = await vault("reader6", pass, "practice");
  await assert.rejects(importPractice(v, new Blob([base.bytes]), p));
  await assert.rejects(
    add(v, base, { pin: key.pin, manifests: [base.digest] }),
  );
  await assert.rejects(add(v, base, config([a], signer().pin)));
  await assert.rejects(
    add(v, { ...base, offer: { ...a, sha256: "a".repeat(64) } }),
  );
  await add(v, base);
  const old = v.state.books[id].digest;
  await assert.rejects(add(v, base));
  for (const change of [
    (b, d, f, m) => (m.scope = "public-practice-media-v5"),
    (b, d, f, m) => (m.scope = "founder-batch-v1"),
    (b, d, f, m) => (m.keyId = "pilot"),
    (b, d, f, m) => m.units[0].forms.push({ id: "official" }),
    (b, d, f, m) => (m.minimumReader = 2),
    (b) => b.units[0].programs.push({ id: "not-allowed" }),
    (b) => (b.units[0].practice = []),
    (b) => delete b.units[0].practice[0].explain,
    (b) => (b.units[0].practice[0].hint = { ur: "test" }),
    (b) => (b.units[0].practice[0].resourceId = "wrong"),
    (b) => (b.units[0].pages[0].id = "bad/path"),
    (b, d) => (d[0].original = "a".repeat(64)),
    (b, d) => (d[0].clearance = "founder-device"),
    (b, d, f) => (f[0] = Buffer.from("not gzip")),
  ])
    await assert.rejects(add(v, garden6(key, id, { revision: 3, change })));
  const next = garden6(key, id, { revision: 3 });
  const bad = Buffer.from(next.bytes);
  bad[bad.length - 1] ^= 1;
  await assert.rejects(add(v, next, undefined, bad));
  await assert.rejects(
    add(v, { ...next, offer: { ...next.offer, expires: 1 } }),
  );
  assert.equal(v.state.books[id].digest, old);
  await removePractice(v, id, old);
  v = await vault("reader6", pass);
  assert(!eligible(v, p, a));
  await assert.rejects(add(v, base));
  await assert.rejects(add(v, garden6(key, id, { revision: 1 })));
  await add(v, next);
  assert.equal(v.state.books[id].data.revision, 3);
});
test("EMA6 only the bounded Grade 2 order exception and 13 units maximum", async () => {
  const v = await vault("ordered6", pass, "practice");
  await add(v, garden6(key, "g2-science", { ordered: true }));
  await assert.rejects(add(v, garden6(key, id, { ordered: true })));
  await assert.rejects(add(v, garden6(key, id, { units: 14 })));
  await add(v, garden6(key, id, { units: 13 }));
});
