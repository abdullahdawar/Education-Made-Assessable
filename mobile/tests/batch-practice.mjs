import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { original } from "../tools/batch-practice.mjs";
import { fixture, hash } from "./batch-fixture.js";
import { checkEntry } from "../src/batch.ts";
import { checkReaderRound, checkRound } from "../src/rounds.ts";
import { verifyPreview } from "../src/packages.ts";
const { samples, pins, index, seal } = fixture(hash("local simulator"), true);
const plain = samples.get("g3-english"),
  picture = samples.get("g2-pakistan-studies");
const env = {
  MODE: "founder-batch",
  VITE_FOUNDER_DEVICE: pins.device,
  VITE_FOUNDER_ATTESTATION: pins.attestation,
  VITE_FOUNDER_UNTIL: String(pins.until),
};
const result = await build({
  stdin: {
    contents:
      'export {checkStudy} from "./src/study.ts";export {checkBook} from "./src/reader.ts";export {verifyPreview} from "./src/packages.ts";export {studyScope} from "./src/founder.ts";',
    resolveDir: process.cwd(),
  },
  define: { "import.meta.env": JSON.stringify(env) },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const qa = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].contents).toString("base64")
);
test("ordered projection binds raw source, hint and choice IDs, holds stay excluded", () => {
  const raw = {
    id: "pick",
    prompt: { en: "Pick twice" },
    hint: { en: "Use both." },
    choices: [
      { id: "a", label: { en: "A" } },
      { id: "b", label: { en: "B" } },
    ],
    answer: ["b", "a"],
  };
  const review = {
    activity: "qa",
    id: raw.id,
    source: hash(JSON.stringify(raw)),
    reasons: ["missing-explanation"],
  };
  const row = original(review, raw);
  assert.deepEqual(row.solution, [1, 0]);
  assert.deepEqual(row.tiles, [{ en: "A" }, { en: "B" }]);
  assert(!("explain" in row));
  assert.throws(() => original(review, { ...raw, answer: ["a", "b"] }));
  assert.throws(() =>
    original(
      { ...review, reasons: ["missing-explanation", "locale-policy"] },
      raw,
    ),
  );
  assert.throws(() => checkReaderRound(row, "en"));
  assert.throws(() => checkRound(row, "en"));
});
test("private course validation binds art, exact locales, scope and source hash", async () => {
  for (const f of [plain, picture]) {
    const entry = index.entries.find((e) => e.course === f.book.course);
    const validate = async (book) => {
      await qa.checkBook(book, qa.studyScope);
      qa.checkStudy(book, f.assets, entry.book);
      await checkEntry(entry, book, f.assets, entry.manifest, entry.book);
    };
    await validate(f.book);
    for (const change of [
      (r) => (r.source = hash("changed")),
      (r) => (r.activity = "different"),
      (r) => (r.tiles[0].ur = "الف"),
      (r) => (r.resourceId = "other"),
      (r) => delete r.hint,
    ]) {
      const bad = structuredClone(f.book);
      change(bad.units[0].practice[0]);
      await assert.rejects(validate(bad));
    }
  }
  await assert.rejects(qa.checkBook(plain.book, "public-practice-media-v5"));
  const bad = structuredClone(picture.book);
  delete bad.units[0].practice[0].explain;
  await assert.rejects(qa.checkBook(bad, qa.studyScope));
});
test("private rights cover the full short session, standard minimum still applies", async () => {
  const m = JSON.parse(Buffer.from(plain.pack.manifest, "base64url"));
  const verify = (fn, obj) => {
    const raw = Buffer.from(JSON.stringify(obj));
    return fn(raw, seal(raw), pins.pin, m.course, true, true);
  };
  await verify(qa.verifyPreview, m);
  await assert.rejects(verify(verifyPreview, m));
  for (const file of m.files) {
    file.rightsExpiry--;
    await assert.rejects(verify(qa.verifyPreview, m));
    file.rightsExpiry++;
  }
  m.keyId = "pilot";
  m.scope = "public-practice-media-v5";
  await assert.rejects(verify(verifyPreview, m));
  for (const file of m.files) file.rightsExpiry += 181 * 86400;
  await verify(verifyPreview, m);
  await assert.rejects(verify(qa.verifyPreview, m));
});
