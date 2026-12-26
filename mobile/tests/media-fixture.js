import { createHash } from "node:crypto";
import { lessonPDF } from "../src/practiceMedia.ts";
import { frame } from "../tools/frame-media.mjs";
export function mediaFixture(key, wav, mutate = () => {}, revision = 3) {
  const pdf = lessonPDF("Look at the seeds.");
  const files = [pdf, wav];
  const item = key.make(revision, (b, m) => {
    m.scope = "public-practice-media-v2";
    files.forEach((file, i) =>
      m.files.push({
        unit: "seeds",
        page: "read",
        locale: "en",
        source: b.units[0].pages[0].hashes.en,
        clearance: "public-practice",
        path: "media/seeds/read/en." + (i ? "wav" : "pdf"),
        bytes: file.length,
        sha256: createHash("sha256").update(file).digest("hex"),
        rightsExpiry: m.files[0].rightsExpiry,
        mime: i ? "audio/wav" : "application/pdf",
      }),
    );
    mutate(m.files[2], m);
  });
  return { ...item, bytes: frame(item.pack, files) };
}
