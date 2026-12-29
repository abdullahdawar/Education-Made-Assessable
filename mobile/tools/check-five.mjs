// Run from mobile with the protected simulator environment and test artifacts.
import { readFileSync as read } from "node:fs";
import { build } from "esbuild";
import { createHash, createPublicKey, verify } from "node:crypto";
import assert from "node:assert/strict";
import { enabled as ordinary } from "../src/sidecar.ts";
import { evidence } from "../src/batch.ts";
const d = process.argv[2],
  env = process.env,
  sha = (x) => createHash("sha256").update(x).digest("hex");
const index = JSON.parse(env.VITE_FOUNDER_INDEX),
  p = JSON.parse(env.VITE_FOUNDER_SIDECARS);
const key = (x) =>
  createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x }, format: "jwk" });
assert(
  verify(
    null,
    Buffer.from(env.VITE_FOUNDER_INDEX),
    key(index.pin),
    Buffer.from(env.VITE_FOUNDER_SIGNATURE, "base64url"),
  ),
);
assert.equal(index.device, read(d + "/target", "utf8"));
assert.equal(ordinary, false);
assert.equal(index.attestation, sha(read(d + "/authorization")));
assert.equal(index.pin, env.VITE_FOUNDER_PIN);
assert.equal(sha(env.VITE_FOUNDER_INDEX), env.VITE_FOUNDER_DIGEST);
const templates = process.argv[3] + "/output/local/ema-templates/";
const original = read(templates + "index.invalid.json");
assert.equal(
  sha(original),
  "971b863ef822864f167dcc5f4dc461fac214e234a58d40ab3a0b63c4d2624b8b",
);
for (const [i, entry] of JSON.parse(original).entries.entries()) {
  const path = templates + entry.course + "/";
  const book = read(path + "course.json"),
    raw = read(path + "manifest.invalid.json");
  assert.equal(sha(book), entry.book);
  assert.equal(sha(raw), entry.manifest);
  const m = JSON.parse(raw);
  m.scope = [
    "founder-batch-v1",
    index.device,
    index.until,
    index.attestation,
  ].join("/");
  for (const file of m.files) file.rightsExpiry = index.until;
  const assets = m.files.slice(1);
  assert.deepEqual(index.entries[i], {
    ...entry,
    manifest: sha(JSON.stringify(m)),
    assets: sha(JSON.stringify(assets)),
    voices: sha(JSON.stringify(evidence(JSON.parse(book), assets).voices)),
  });
}
const seventeen = env.VITE_FOUNDER_WRITTEN_SET === "private-seventeen-v1";
const ten = seventeen || env.VITE_FOUNDER_WRITTEN_SET === "private-ten-v1";
const expanded = ten || env.VITE_FOUNDER_WRITTEN_SET === "private-eight-v1";
assert(expanded || env.VITE_FOUNDER_WRITTEN_SET === "private-five-v1");
// Expose the private build guard to this in-memory test module only.
async function fixture(
  policy,
  mode = "founder-batch",
  set = env.VITE_FOUNDER_WRITTEN_SET,
) {
  const compiled = await build({
    stdin: {
      contents: read("src/sidecar.ts", "utf8") + "\nexport {policy};",
      resolveDir: process.cwd() + "/src",
      loader: "ts",
    },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    define: {
      "import.meta.env": JSON.stringify({
        MODE: mode,
        VITE_FOUNDER_PIN: index.pin,
        VITE_FOUNDER_WRITTEN_SET: set,
        VITE_FOUNDER_SIDECARS: JSON.stringify(policy),
      }),
    },
  });
  return import(
    "data:text/javascript;base64," +
      Buffer.from(compiled.outputFiles[0].contents).toString("base64")
  );
}
const { validate, verifyUrduBase, policy } = await fixture(p);
assert.deepEqual(policy(), p);
assert.throws((await fixture(p, "production")).policy);
if (seventeen)
  assert.throws((await fixture(p, "founder-batch", "private-ten-v1")).policy);
if (ten)
  assert.throws((await fixture(p, "founder-batch", "private-eight-v1")).policy);
if (expanded)
  assert.throws((await fixture(p, "founder-batch", "private-five-v1")).policy);
for (const mutate of [
  (x) => x.pairs.pop(),
  (x) => (x.pairs[0].pin = index.pin),
  (x) => (x.pairs[0].pin = x.pairs[1].pin),
  (x) => (x.pairs[0].base = x.pairs[1].base),
  (x) => (x.pairs[0].target = x.pairs[1].target),
  (x) => (x.pairs[0].course = "g1-mathematics"),
  (x) => (x.pairs[0].course = "g2-pakistan-studies"),
  (x) => (x.pairs[0].course = "g3-pakistan-studies"),
  (x) => (x.pairs[0].course = "g3-islamiyat"),
  (x) => (x.pairs[0].course = "g6-science"),
  (x) => (x.pairs[0].course = "g6-pakistan-studies"),
]) {
  const bad = structuredClone(p);
  mutate(bad);
  assert.throws((await fixture(bad)).policy);
}
const ledger = new Set(
  read(d + "/subpages", "utf8")
    .trim()
    .split("\n"),
);

assert.equal(index.entries.length, 33);
assert.equal(p.version, 1);
assert.equal(p.pairs.length, seventeen ? 17 : ten ? 10 : expanded ? 8 : 5);
assert.equal(
  new Set([index.pin, ...p.pairs.map((x) => x.pin)]).size,
  seventeen ? 18 : ten ? 11 : expanded ? 9 : 6,
);
assert.equal(
  sha(read(d + "/subpages")),
  seventeen
    ? "b9782b3ee37c1f4d6d317cd6b05fd465728e2de8ce391f8b17646e1c0e99ab01"
    : ten
      ? "747b64a31676ce36f8a154c4651db4a8d45ba84ec8ef90a8112f4b22b62423aa"
      : expanded
        ? "358228327eed6f65e963b5b04b890cf18aac6c0d5b9c23dad2c0d6ad1299ff36"
        : "7a67e307f5853e49a4b4439ef9d74b8839e13588876409fe315050e3c8f3e5e0",
);
for (const pair of p.pairs) {
  const frame = read(d + "/" + pair.course + ".ema"),
    pack = JSON.parse(frame.subarray(8, 8 + frame.readUInt32BE(4))),
    base = JSON.parse(Buffer.from(pack.course, "base64url"));
  assert.equal(sha(Buffer.from(pack.manifest, "base64url")), pair.base);
  assert.equal(
    index.entries.find((x) => x.course === pair.course).manifest,
    pair.base,
  );
  const f = read(d + "/" + pair.course + ".urp"),
    end = 8 + f.readUInt32BE(4),
    body = f.subarray(72, end),
    h = JSON.parse(body);
  assert.equal(sha(f.subarray(8, end)), pair.target);
  assert(verify(null, body, key(pair.pin), f.subarray(8, 72)));

  assert.equal(pair.bytes, f.length);
  for (const x of [index.pin, ...p.pairs.map((t) => t.pin)])
    if (x !== pair.pin) assert(!verify(null, body, key(x), f.subarray(8, 72)));
  const check = (x) => validate(x, base, pair, index.device, index.until);

  if (pair.course === "g1-urdu") await verifyUrduBase(base, h.book, h.units);
  console.log(pair.course, check(h).length);
  for (const delta of [
    { scope: "public-practice-media-v6" },
    { revision: 0 },
    { revision: h.revision + 1 },
    { course: "g3-english" },
    { device: "0".repeat(64) },
    { base: "0".repeat(64) },
    { until: 1 },
    { locale: "ps" },
    { audio: [] },
  ])
    assert.throws(() => check({ ...h, ...delta }));
  let pos = end;
  for (const u of h.units)
    for (const doc of u.files)
      for (const [j, img] of doc.images.entries()) {
        assert(
          ledger.delete([doc.original, j + 1, img.bytes, img.sha].join(" ")),
        );
        assert.equal(sha(f.subarray(pos, pos + img.bytes)), img.sha);
        pos += img.bytes;
      }
  assert.equal(pos, f.length);
}
assert.equal(ledger.size, 0);
