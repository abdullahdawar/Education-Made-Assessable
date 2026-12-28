// Run against the protected simulator frames before session expiry.
import { build } from "esbuild";
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { generateKeyPairSync, sign } from "node:crypto";
import { verifyPreview as ordinary } from "../src/packages.ts";
const d = process.argv[2];
const env = {
  MODE: "founder-batch",
  ...Object.fromEntries(
    Object.entries(process.env).filter(([k]) => k.startsWith("VITE_FOUNDER_")),
  ),
};
const r = await build({
  stdin: {
    contents:
      'export {verifyPreview} from "./src/packages.ts"; export {loadIndex} from "./src/founder.ts"; export {checkStudy} from "./src/study.ts";',
    resolveDir: process.cwd(),
  },
  platform: "node",
  format: "esm",
  bundle: true,
  write: false,
  packages: "external",
  define: { "import.meta.env": JSON.stringify(env) },
});
const path = d + "/check.mjs";
const { writeFileSync } = await import("node:fs");
writeFileSync(path, r.outputFiles[0].contents, { mode: 0o600 });
const { verifyPreview, loadIndex, checkStudy } = await import(path);
const index = await loadIndex();
const key = generateKeyPairSync("ed25519");
for (const revision of [1, 2]) {
  const f = read(d + "/" + revision + ".ema"),
    end = 8 + f.readUInt32BE(4),
    p = JSON.parse(f.subarray(8, end)),
    raw = Buffer.from(p.manifest, "base64url"),
    book = JSON.parse(Buffer.from(p.course, "base64url"));
  const args = [raw, p.signature, index.pin, book.course, true, true];
  await assert.rejects(ordinary(...args));
  await assert.rejects(ordinary(...args, true));
  const m = await verifyPreview(...args);
  const a = m.files.slice(1),
    source = m.files[0].sha256;
  checkStudy(book, a, source);
  if (revision === 1) continue;
  for (const change of [
    (x) => (x.scope = "public-practice-media-v6"),
    (x) => (x.files.at(-1).rightsExpiry = 1),
    (x) => (x.keyId = "pilot"),
  ]) {
    const x = structuredClone(m);
    change(x);
    const b = Buffer.from(JSON.stringify(x));
    await assert.rejects(
      verifyPreview(
        b,
        sign(null, b, key.privateKey).toString("base64url"),
        key.publicKey.export({ format: "jwk" }).x,
        book.course,
        true,
        true,
      ),
    );
  }
  for (const change of [
    (x) => x.pop(),
    (x) => (x.at(-1).locale = "ps"),
    (x) => (x.at(-1).mime = "audio/mpeg"),
    (x) => (x.at(-1).unit = x[0].unit),
    (x) => (x.at(-1).original = "0".repeat(64)),
    (x) => (x.at(-1).source = "0".repeat(64)),
  ]) {
    const altered = structuredClone(a);
    change(altered);
    assert.throws(() => checkStudy(book, altered, source));
  }
}
console.log(
  "PASS two signed revisions, four ordinary rejections, nine scope/expiry/media negatives",
);
