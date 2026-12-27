// Input is an already signed public practice envelope and ordered raw files.
// Content review, key custody and digest approval stay outside this encoder.
import { createHash } from "node:crypto";
export function frame(pack, files) {
  const manifest = JSON.parse(Buffer.from(pack.manifest, "base64url"));
  const study = manifest.scope === "public-practice-media-v5";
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
