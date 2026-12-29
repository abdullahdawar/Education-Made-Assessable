// Run from mobile with the protected simulator environment and test artifacts.
import { readFileSync as read } from "node:fs";
import { build } from "esbuild";
import { createHash, createPublicKey, verify } from "node:crypto";
import assert from "node:assert/strict";
import { validate as ordinary } from "../src/sidecar.ts";
const d = process.argv[2],
  env = process.env,
  sha = (x) => createHash("sha256").update(x).digest("hex");
const index = JSON.parse(env.VITE_FOUNDER_INDEX),
  p = JSON.parse(env.VITE_FOUNDER_SIDECARS),
  pair = p.pairs[0];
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
assert.notEqual(index.pin, p.pin);
assert.equal(index.device, read(d + "/target", "utf8"));
const frame = read(d + "/g1-urdu.ema"),
  pack = JSON.parse(frame.subarray(8, 8 + frame.readUInt32BE(4))),
  base = JSON.parse(Buffer.from(pack.course, "base64url"));
assert.equal(sha(Buffer.from(pack.manifest, "base64url")), pair.base);
assert.equal(
  index.entries.find((x) => x.course === "g1-urdu").manifest,
  pair.base,
);
const f = read(d + "/g1-urdu.urp"),
  end = 8 + f.readUInt32BE(4),
  body = f.subarray(72, end),
  h = JSON.parse(body);
assert.equal(sha(f.subarray(8, end)), pair.target);
assert(verify(null, body, key(p.pin), f.subarray(8, 72)));
const compiled = await build({
  entryPoints: ["src/sidecar.ts"],
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  define: {
    "import.meta.env": JSON.stringify({
      MODE: "founder-batch",
      VITE_FOUNDER_WRITTEN_SET: "urdu-base-v2",
      VITE_FOUNDER_SIDECARS: "configured",
    }),
  },
});
const { validate, verifyUrduBase } = await import(
  "data:text/javascript;base64," +
    Buffer.from(compiled.outputFiles[0].contents).toString("base64")
);
const check = (x) => validate(x, base, pair, index.device, index.until);
assert.throws(() => ordinary(h, base, pair, index.device, index.until));
await verifyUrduBase(base, h.book, h.units);
assert.equal(check(h).length, 120);
for (const delta of [
  { revision: 1 },
  { revision: 3 },
  { scope: "founder-urdu-pages-v1" },
  { scope: "public-practice-media-v6" },
  { base: "a".repeat(64) },
  { until: 1 },
  { locale: "en" },
  { audio: [] },
]) {
  assert.throws(() => check({ ...h, ...delta }));
}
for (const mutate of [
  (b) => (b.revision = 3),
  (b) => b.units[0].pages.reverse(),
  (b) => (b.units[0].pages[0].body.en = "placeholder"),
  (b) => b.units.pop(),
]) {
  const b = structuredClone(h.book);
  mutate(b);
  await assert.rejects(verifyUrduBase(base, b, h.units));
}
const ledger = new Set(
  read(d + "/subpages", "utf8")
    .trim()
    .split("\n"),
);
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
assert.equal(ledger.size, 0);
assert.equal(pos, f.length);
console.log(
  "PASS 120 pinned page bindings, book, signatures and 13 rejections",
);
