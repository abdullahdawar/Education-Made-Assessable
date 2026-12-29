// Run in the temporary signed simulator session after check-five.mjs.
import assert from "node:assert/strict";
import { readFileSync as read, writeFileSync } from "node:fs";
import { createHash, createPublicKey, verify } from "node:crypto";
import { originalDigest } from "../src/originalPDF.ts";
const d = process.argv[2],
  sha = (b) => createHash("sha256").update(b).digest("hex");
const env = process.env,
  index = JSON.parse(env.VITE_FOUNDER_INDEX);
const key = createPublicKey({
  key: { kty: "OKP", crv: "Ed25519", x: index.pin },
  format: "jwk",
});
assert(
  verify(
    null,
    Buffer.from(env.VITE_FOUNDER_INDEX),
    key,
    Buffer.from(env.VITE_FOUNDER_SIGNATURE, "base64url"),
  ),
);
assert.equal(index.entries.length, 33);
assert.equal(index.device, read(d + "/target", "utf8"));
const legacy = new Map(
  JSON.parse(read(d + "/rows"))
    .filter((x) => x.kind === "existing")
    .map((x) => [x.sha, x]),
);
const pins = [...legacy.keys()].sort().join("\n");
assert.equal(legacy.size, 368);
assert.equal(sha(pins), originalDigest);
const seen = new Set(),
  allDocs = new Set(),
  voices = {};
let bytes = 0,
  assets = 0,
  pages = 0,
  legacyPages = 0;
for (const entry of index.entries) {
  const f = read(d + "/" + entry.course + ".ema");
  assert.equal(f.subarray(0, 4).toString(), "EMA5");
  let pos = 8 + f.readUInt32BE(4);
  const header = JSON.parse(f.subarray(8, pos)),
    raw = Buffer.from(header.manifest, "base64url"),
    m = JSON.parse(raw);
  assert.equal(m.course, entry.course);
  assert.equal(sha(raw), entry.manifest);
  assert(verify(null, raw, key, Buffer.from(header.signature, "base64url")));
  assert.equal(sha(Buffer.from(header.course, "base64url")), entry.book);
  bytes += f.length;
  for (const a of m.files.slice(1)) {
    assert.equal(sha(f.subarray(pos, pos + a.bytes)), a.sha256);
    pos += a.bytes;
    assets++;
    assert.notEqual(a.mime, "application/pdf");
    if (a.voiceId) {
      assert.notEqual(a.locale, "ur");
      voices[a.voiceId] = (voices[a.voiceId] || 0) + 1;
    }
    if (a.binding !== "unit" && a.binding !== "worksheet") continue;
    pages++;
    allDocs.add(a.original);
    if (a.locale !== "ur") continue;
    const r = legacy.get(a.original);
    assert(
      r && r.course === entry.course && r.unit === a.unit && r.bytes <= 98304,
    );
    const data = read(r.path);
    assert.equal(data.length, r.bytes);
    assert.equal(sha(data), a.original);
    assert.equal(data.subarray(0, 5).toString(), "%PDF-");
    legacyPages++;
    seen.add(a.original);
  }
  assert.equal(pos, f.length);
}
assert.deepEqual(voices, { bella: 649, adam: 649, "omnivoice-peshawari": 423 });
assert.equal(assets, 6230);
assert.equal(seen.size, 368);
assert.equal(legacyPages, 385);
writeFileSync(d + "/pdf-pins", pins, { flag: "wx", mode: 0o600 });
console.log({
  voices,
  bytes,
  assets,
  pages,
  documents: allDocs.size,
  legacyPages,
});
