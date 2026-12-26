import { createHash } from "node:crypto";
import { frame } from "../tools/frame-media.mjs";
export function voiceFixture(key, files, change = () => {}) {
  const item = key.make(5, (book, m) => {
    m.scope = "public-practice-media-v4";
    const page = book.units[0].pages[0];
    for (const [i, f] of files.entries()) {
      const voiceId = ["qa-one", "qa-two"][i];
      m.files.push({
        unit: "seeds",
        page: page.id,
        locale: "en",
        voiceId,
        binding: "lesson",
        source: page.hashes.en,
        clearance: "public-practice",
        path: "speech/seeds/read/en/" + voiceId + ".mp3",
        bytes: f.length,
        sha256: createHash("sha256").update(f).digest("hex"),
        rightsExpiry: m.files[0].rightsExpiry,
        mime: "audio/mpeg",
      });
    }
    change(m);
  });
  return { ...item, bytes: frame(item.pack, files) };
}
