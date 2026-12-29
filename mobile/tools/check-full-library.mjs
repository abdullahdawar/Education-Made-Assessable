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

// Only the explicit seventeen-course private cohort may supply written PDFs.
// Derive lengths from the pinned source files, never from the incoming filename.
if (process.argv[3] === "written-originals-v1") {
  assert.equal(env.VITE_FOUNDER_WRITTEN_SET, "private-seventeen-v1");
  const { writtenPin } = await import("../src/writtenPDF.ts");
  const rows = JSON.parse(read(d + "/subset"));
  const candidates = new Map(rows.map((row) => [row.sha, row]));
  const lines = [];
  assert.equal(rows.length, 1264);
  for (const pair of JSON.parse(env.VITE_FOUNDER_SIDECARS).pairs) {
    const frame = read(d + "/" + pair.course + ".urp"),
      end = 8 + frame.readUInt32BE(4);
    assert.equal(sha(frame.subarray(8, end)), pair.target);
    const h = JSON.parse(frame.subarray(72, end));
    assert.equal(h.course, pair.course);
    assert.equal(h.base, pair.base);
    assert.equal(h.device, index.device);
    assert.equal(h.until, index.until);
    for (const u of h.units)
      for (const [i, f] of u.files.entries()) {
        const r = candidates.get(f.original);
        assert(
          r &&
            r.course === h.course &&
            r.unit === u.id &&
            r.manifest === u.manifest,
        );
        assert.equal(f.id, i ? "homework-" + i : "notes");
        assert(r.path.endsWith("/" + f.id + ".pdf"));
        const bytes = read(r.path);
        assert.equal(sha(bytes), f.original);
        assert.equal(bytes.length, r.bytes);
        assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
        assert(
          bytes.length <= 98817 && f.images.length >= 1 && f.images.length <= 8,
        );
        if (r.pages) assert.equal(r.pages, f.images.length);
        lines.push([f.original, bytes.length, f.images.length].join(" "));
        candidates.delete(f.original);
      }
  }
  assert.equal(candidates.size, 0);
  const manifest = lines.sort().join("\n");
  assert.equal(sha(manifest), writtenPin);
  writeFileSync(d + "/written-pins", manifest, { flag: "wx", mode: 0o600 });
  writeFileSync(
    d + "/written-lengths",
    lines.map((l) => l.split(" ")[1]).join(","),
    { flag: "wx", mode: 0o600 },
  );
  console.log("Verified written originals", lines.length);
}
