import "fake-indexeddb/auto";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  canonical,
  reviewable,
  maxTransport,
  maxCatalogBytes,
} from "../src/courseRegistry.ts";
import { catalog, download } from "../src/download.ts";
import { importPractice } from "../src/localPractice.ts";
import { vault } from "../src/vault.ts";
import { signer } from "./practice-fixture.js";
const ids = Array.from({ length: 6 }, (_, i) =>
  [
    "english",
    "mathematics",
    "science",
    "pakistan-studies",
    "urdu",
    "islamiyat",
    ...(i >= 3 ? ["computer-science"] : []),
  ].map((subject) => "g" + (i + 1) + "-" + subject),
).flat();
const invalid = [
  "g1-computer-science",
  "g2-computer-science",
  "g3-computer-science",
  "g4-computing",
  "g4-pakistan_studies",
  "g7-science",
  "g1-Science",
  "__proto__",
  "constructor",
  "g2-english/../science",
];
const hash = (s) => createHash("sha256").update(s).digest("hex");
test("canonical identity independently matches prior grade evidence", () => {
  const actual = Object.keys(
    JSON.parse(
      readFileSync(new URL("../src/courseRegistry.json", import.meta.url)),
    ),
  );
  assert.deepEqual(actual.sort(), [...ids].sort());
  for (let i = 1; i <= 6; i++) {
    const file = i === 1 ? "grade1-export" : "grade" + i + "-reader";
    const evidence = readFileSync(
      new URL(
        "../../docs/architecture/" + file + "-evidence.json",
        import.meta.url,
      ),
      "utf8",
    );
    const names = new Set(
      [...evidence.matchAll(/"(g[1-6]-[a-z-]+)"/g)].map((x) => x[1]),
    );
    assert.deepEqual(
      names,
      new Set(ids.filter((c) => c.startsWith("g" + i + "-"))),
    );
  }
  assert.equal(ids.filter(reviewable).length, 33);
  for (const id of invalid) assert.equal(canonical(id), false);
});
test("39 maximum-size catalog rows, no package fetch, no implicit entitlement", async (t) => {
  const v = await vault("inventory", "synthetic inventory pass", "practice"),
    s = signer();
  const list = ids.map((course) => ({
    course,
    revision: 1,
    expires: Math.floor(Date.now() / 1000) + 300 * 86400,
    bytes: 66 * 1048576,
    manifestSha256: hash(course),
    sha256: hash("file-" + course),
  }));
  const all = { pin: s.pin, manifests: list.map((a) => a.manifestSha256) };
  const origin = "https://practice.invalid",
    signal = new AbortController().signal,
    noop = () => {};
  let rows = list,
    requested = 0;
  const real = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = real;
  });
  globalThis.fetch = async (url, options) => {
    assert.equal(url, origin + "/practice/v1/catalog");
    assert.equal(options.method, "GET");
    requested++;
    const body = JSON.stringify({ courses: rows });
    return new Response(body, {
      headers: {
        "Content-Length": String(body.length),
        "Content-Type": "application/json",
      },
    });
  };
  const check = (policy = all) => catalog(v, policy, origin, signal, noop);
  assert.equal(maxTransport, 66 * 1048576);
  assert.equal(maxCatalogBytes, 3 * 1024 ** 3);
  assert.deepEqual(
    (await check()).map((a) => a.course),
    ids.filter(reviewable),
  );
  assert.deepEqual(await check({ ...all, manifests: [] }), []);
  assert.deepEqual(
    await check({ ...all, manifests: [list[0].manifestSha256] }),
    [list[0]],
  );
  assert.equal(requested, 3);
  for (const a of list.filter((a) => !reviewable(a.course)))
    await assert.rejects(download(v, all, origin, a, signal, noop));
  assert.equal(requested, 3);
  for (rows of [
    [...list, list[0]],
    [list[0], list[0]],
    [{ ...list[0], bytes: maxTransport + 1 }],
    ...invalid.map((course) => [{ ...list[0], course }]),
  ])
    await assert.rejects(check());
  assert.deepEqual(v.state.books, {});
  assert.equal(v.state.transfer, undefined);
});
test("a signed file cannot promote a religious or noncanonical course", async () => {
  const v = await vault("registry", "synthetic registry pass", "practice"),
    s = signer();
  for (const id of [...invalid, ...ids.filter((id) => !reviewable(id))]) {
    const f = s.make(1, (b, m) => {
      b.course = m.course = id;
    });
    await assert.rejects(
      importPractice(v, new Blob([JSON.stringify(f.pack)]), {
        pin: s.pin,
        manifests: [f.digest],
      }),
    );
  }
  assert.deepEqual(v.state.books, {});
});

test("low estimated headroom stops before the first range without activating a course", async (t) => {
  const s = signer(),
    v = await vault("capacity", "temporary capacity pass", "practice");
  const a = {
    course: "g4-computer-science",
    revision: 1,
    bytes: maxTransport,
    expires: Math.floor(Date.now() / 1000) + 300 * 86400,
    sha256: hash("synthetic"),
    manifestSha256: hash("approved test"),
  };
  const real = globalThis.fetch;
  const previous = Object.getOwnPropertyDescriptor(navigator, "storage");
  t.after(() => {
    globalThis.fetch = real;
    if (previous) Object.defineProperty(navigator, "storage", previous);
    else delete navigator.storage;
  });
  Object.defineProperty(navigator, "storage", {
    configurable: true,
    value: { estimate: async () => ({ quota: maxTransport, usage: 1 }) },
  });
  const calls = [];
  globalThis.fetch = async (_, req) => {
    calls.push(req.method);
    return new Response(null, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Accept-Ranges": "bytes",
        "Content-Length": String(a.bytes),
        ETag: '"' + a.sha256 + '"',
      },
    });
  };
  await assert.rejects(
    download(
      v,
      { pin: s.pin, manifests: [a.manifestSha256] },
      "https://practice.invalid",
      a,
      new AbortController().signal,
      () => {},
    ),
    { name: "QuotaExceededError" },
  );
  assert.deepEqual(calls, ["HEAD"]);
  assert.deepEqual(v.state.books, {});
});
