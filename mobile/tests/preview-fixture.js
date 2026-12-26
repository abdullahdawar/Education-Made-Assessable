import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { frame } from "../tools/frame-media.mjs";
const hash = (b) => createHash("sha256").update(b).digest("hex");
export function previewFixture(key, original, images, mp3, change = () => {}) {
  const files = [...images.map((p) => gzipSync(p)), mp3];
  const item = key.make(4, (book, m) => {
    m.scope = "public-practice-media-v3";
    const u = book.units[0];
    files.forEach((f, i) => {
      const audio = i === images.length;
      m.files.push({
        unit: u.id,
        page: audio ? "read" : "",
        locale: "en",
        binding: audio ? "lesson" : "unit",
        source: audio
          ? u.pages[0].hashes.en
          : hash(JSON.stringify(u.pages.map((p) => [p.id, p.hashes.en]))),
        ...(audio
          ? {}
          : { number: i + 1, count: images.length, original: hash(original) }),
        clearance: "public-practice",
        path: audio
          ? "speech/seeds/read/en.mp3"
          : "notes/seeds/en/" + (i + 1) + ".grayz",
        bytes: f.length,
        sha256: hash(f),
        rightsExpiry: m.files[0].rightsExpiry,
        mime: audio ? "audio/mpeg" : "application/vnd.ema.gray-gzip",
      });
    });
    change(m);
  });
  return { ...item, bytes: frame(item.pack, files) };
}
