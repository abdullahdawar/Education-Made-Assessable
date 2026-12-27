import { createHash } from "node:crypto";
import { studyFixture, orderedFixture } from "./study-fixture.js";
export function garden6(
  key,
  course,
  {
    units = 1,
    revision = 2,
    page = Buffer.alloc(1024 * 1448),
    change = () => {},
    ordered = false,
  } = {},
) {
  const settings = {
    original: "synthetic",
    pages: [page],
    units,
    revision,
    encode(pack, files) {
      const header = Buffer.from(JSON.stringify(pack)),
        prefix = Buffer.alloc(8);
      prefix.write("EMA6");
      prefix.writeUInt32BE(header.length, 4);
      return Buffer.concat([prefix, header, ...files]);
    },
  };
  function mutate(book, assets, files, m) {
    book.course = m.course = course;
    m.keyId = "public-practice-v6";
    m.scope = "public-practice-media-v6";
    change(book, assets, files, m);
  }
  const f = ordered
    ? orderedFixture(key, settings, mutate)
    : studyFixture(key, { ...settings, mutate });
  const offer = {
    course,
    revision,
    bytes: f.bytes.length,
    manifestSha256: f.digest,
    sha256: createHash("sha256").update(f.bytes).digest("hex"),
    expires: Math.floor(Date.now() / 1000) + 300 * 86400,
  };
  return { ...f, offer };
}
