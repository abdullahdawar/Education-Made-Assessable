// Input is an already signed public practice envelope and ordered raw files.
// Content review, key custody and digest approval stay outside this encoder.
import registry from "../src/courseRegistry.json" with { type: "json" };
import { createHash } from "node:crypto";
export function frame(pack, files) {
  return encode(pack, files, false);
}
// Only frames an already signed private envelope. Never rewrite public metadata.
export function frameFounder(pack, files) {
  return encode(pack, files, true);
}
function encode(pack, files, founder) {
  const manifest = JSON.parse(Buffer.from(pack.manifest, "base64url"));
  if (
    founder &&
    !(
      ((manifest.keyId === "founder-batch-v1" &&
        Object.hasOwn(registry, manifest.course) &&
        registry[manifest.course] === "review-required" &&
        /^founder-batch-v1\/[a-f0-9]{64}\/[1-9][0-9]{9}\/[a-f0-9]{64}$/.test(
          manifest.scope,
        )) ||
        (manifest.keyId === "founder-ios-v1" &&
          manifest.course === "g2-science" &&
          /^founder-ios-g2-science-v5\/[0-9a-f]{64}\/[1-9][0-9]{9}$/.test(
            manifest.scope,
          ))) &&
      manifest.files.slice(1).every((a) => a.clearance === "founder-device")
    )
  )
    throw Error("Private frame");
  const study = founder || manifest.scope === "public-practice-media-v5";
  const voices = study || manifest.scope === "public-practice-media-v4";
  const preview = voices || manifest.scope === "public-practice-media-v3";
  if (
    (!preview && manifest.scope !== "public-practice-media-v2") ||
    files.length !== manifest.files.length - 1 ||
    !files.length
  )
    throw Error("Media list");
  for (const [i, file] of files.entries()) {
    const a = manifest.files[i + 1];
    if (
      file.length !== a.bytes ||
      createHash("sha256").update(file).digest("hex") !== a.sha256
    )
      throw Error("Media mismatch");
  }
  const header = Buffer.from(JSON.stringify(pack));
  const prefix = Buffer.alloc(8);
  prefix.write(study ? "EMA5" : voices ? "EMA4" : preview ? "EMA3" : "EMA2");
  prefix.writeUInt32BE(header.length, 4);
  return Buffer.concat([prefix, header, ...files]);
}
