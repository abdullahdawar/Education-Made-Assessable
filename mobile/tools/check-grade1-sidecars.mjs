// Run inside the isolated QA build environment. No source text or keys in output.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash, createPublicKey, verify } from "node:crypto";
const dir = process.argv[2];
const read = (name) => readFileSync(dir + "/" + name);
const sha = (data) => createHash("sha256").update(data).digest("hex");
const env = process.env,
  raw = env.VITE_FOUNDER_INDEX;
const policy = JSON.parse(env.VITE_FOUNDER_SIDECARS),
  index = JSON.parse(raw);
const publicKey = (x) =>
  createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x }, format: "jwk" });
assert.equal(env.VITE_FOUNDER_WRITTEN_SET, "grade1-review-v2");
assert.equal(index.version, 1);
assert.equal(index.entries.length, 33);
assert.equal(sha(raw), env.VITE_FOUNDER_DIGEST);
assert(
  verify(
    null,
    Buffer.from(raw),
    publicKey(index.pin),
    Buffer.from(env.VITE_FOUNDER_SIGNATURE, "base64url"),
  ),
);
assert.equal(index.device, read("target").toString());
assert(index.until > Date.now() / 1000);
assert.notEqual(policy.pin, index.pin);
const ledger = read("subpages");
assert.equal(
  sha(ledger),
  "2147ed4fde42bc1b4c507debce6920fab76914b9ced9da3c3d5188686090036d",
);
const keys = new Set(ledger.toString().trim().split("\n"));
assert.deepEqual(policy.pairs.map((x) => x.course).sort(), [
  "g1-pakistan-studies",
  "g1-science",
]);
for (const pair of policy.pairs) {
  const data = read(pair.course + ".urp"),
    end = data.readUInt32BE(4) + 8;
  assert.equal(data.subarray(0, 4).toString(), "URP1");
  assert.equal(data.length, pair.bytes);
  assert.equal(sha(data.subarray(8, end)), pair.target);
  const body = data.subarray(72, end);
  assert(verify(null, body, publicKey(policy.pin), data.subarray(8, 72)));
  const h = JSON.parse(body);
  assert.equal(
    h.base,
    index.entries.find((e) => e.course === pair.course).manifest,
  );
  assert.equal(h.base, pair.base);
  assert.equal(h.course, pair.course);
  assert.equal(h.device, index.device);
  assert.equal(h.until, index.until);
  assert.equal(h.locale, "ur");
  assert.equal(h.scope, "founder-urdu-pages-v1");
  assert.equal(
    sha(JSON.stringify(h.units)),
    h.course === "g1-science"
      ? "537070b1bf55f151a8f493afe43df7552b64d897eca5ec8ebbeb954a13b15090"
      : "9f2398bf465d98525532ac8c5eee5aaf042a80d25a58a22442cf8d3fddb4c4fc",
  );
  let pos = end;
  for (const u of h.units)
    for (const f of u.files)
      for (const [j, x] of f.images.entries()) {
        assert.equal(sha(data.subarray(pos, pos + x.bytes)), x.sha);
        assert(keys.delete([f.original, j + 1, x.bytes, x.sha].join(" ")));
        pos += x.bytes;
      }
  assert.equal(pos, data.length);
}
assert.equal(keys.size, 0);
console.log("PASS two Grade 1 updates and 161 PDF-page bindings");
