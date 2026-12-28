// Local review only. Pin one private projection, never consume a release key.
import { readFileSync as read } from "node:fs";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { execFileSync as run } from "node:child_process";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
const [root, target, out] = process.argv.slice(2);
const group = target === "course-review";

const course = "g4-mathematics",
  unit = group ? out.split("/").at(-1) : "numbers-above-and-below-zero";
const base = root + "/output/local/",
  dir = base + "urdu-" + course + "-" + unit + "/",
  live = base + "unified-classroom/";
const sha = (b) => createHash("sha256").update(b).digest("hex");
const json = (f) => JSON.parse(read(f));
const digest = sha(read(dir + "manifest.json"));
if (!group)
  assert.equal(
    digest,
    "4b200b94fd0940876ec73f5789dd8edf22ad7ad9b26e1eecebfcb52e01d7d533",
  );
const m = json(dir + "manifest.json"),
  w = json(dir + "written.json");
assert.equal(m.status, "private-review");
assert.equal(m.course, course);
assert.equal(m.unit, unit);
assert(!m.review && !w.review);
assert.equal(sha(read(dir + "written.json")), m.files.written.sha256);
const source = JSON.parse(
  run(
    "git",
    [
      "-C",
      root,
      "show",
      "5ec77880264ddc24faffa09b9e00b838dd581d86:curriculum/grade-4-v2/mathematics.json",
    ],
    { maxBuffer: 16000000 },
  ),
).units.find((x) => x.slug === unit);
const liveUnit = json(live + "import.json").units.find(
  (x) => x.grade === 4 && x.subject === "mathematics" && x.slug === unit,
);
assert.deepEqual(
  liveUnit.resources.map(({ id, path }) => ({
    id,
    path,
    sha256: sha(read(live + path)),
  })),
  m.resources,
);
assert.deepEqual(source.activities, liveUnit.activities);
const row = (id, en, ur) => ({ id, source: sha(en), ur: sha(ur) });
assert.deepEqual(
  source.objectives.map((o, i) => row(o.reference, o.label.en, w.goals[i])),
  m.objectives,
);
assert.deepEqual(
  source.activities
    .flatMap((a) => a.rounds)
    .map((r, i) => {
      const t = w.practice[i];
      assert.equal(r.id, t.id);
      assert.deepEqual(
        r.choices.map((c) => c.id),
        t.choices.map((c) => c.id),
      );
      return row(r.id, JSON.stringify(r), JSON.stringify(t));
    }),
  m.rounds,
);
assert.deepEqual(
  source.homework.map((h, i) => ({
    number: i + 1,
    source: sha(h.en),
    ur: sha(w.tasks[i]),
  })),
  m.worksheets,
);
assert.deepEqual(
  source.lessons.map((l, i) =>
    row(l.id, l.body.en, JSON.stringify(w.lessons[i])),
  ),
  m.lessons,
);
const pages = source.lessons.map((l, i) => {
  assert.equal(l.id, w.lessons[i].id);
  assert.deepEqual(l.body, liveUnit.lessons[i].body);
  const body = { en: l.body.en, ps: l.body.ps, ur: w.lessons[i].body };
  return {
    id: l.id,
    label: { en: l.label.en, ps: l.label.ps, ur: w.lessons[i].title },
    body,
    hashes: Object.fromEntries(
      Object.entries(body).map(([k, v]) => [k, sha(v)]),
    ),
  };
});
let bytes = 0,
  raster = 0;
const files = Array.from({ length: 8 }, (_, i) => {
  const id = i ? "homework-" + i : "notes",
    path = dir + id + ".pdf",
    pdf = read(path),
    original = sha(pdf);
  bytes += pdf.length;
  assert.equal(original, m.files[id].sha256);
  const count = Number(
    run("pdfinfo", [path])
      .toString()
      .match(/^Pages:\s+(\d+)/m)[1],
  );
  assert.equal(count, m.files[id].pages);
  const images = Array.from({ length: count }, (_, j) => {
    if (group) {
      const pgm = run(
        "pdftoppm",
        [
          "-gray",
          "-singlefile",
          "-scale-to-x",
          "1024",
          "-scale-to-y",
          "1448",
          "-f",
          String(j + 1),
          path,
        ],
        { maxBuffer: 1600000 },
      );
      const header = Buffer.from("P5\n1024 1448\n255\n");
      assert(
        pgm.subarray(0, header.length).equals(header) &&
          pgm.length === header.length + 1024 * 1448,
      );
      const data = gzipSync(pgm.subarray(header.length));
      writeFileSync(out + "/" + id + "-" + (j + 1) + ".grayz", data, {
        flag: "wx",
      });
      raster += data.length;
      return { sha256: sha(data), bytes: data.length };
    }
    const png = run("pdftoppm", [
      "-png",
      "-singlefile",
      "-scale-to",
      "1500",
      "-f",
      String(j + 1),
      path,
    ]);
    raster += png.length;
    return { sha256: sha(png), data: png.toString("base64url") };
  });
  return { id, original, images };
});
console.error({
  bytes,
  raster,
  lessons: pages.length,
  resources: m.resources.length,
});
if (group)
  writeFileSync(
    out + "/unit.json",
    JSON.stringify({
      digest,
      unit,
      pages,
      files,
      title: w.title,
      bytes,
      raster,
    }),
    { flag: "wx" },
  );
else if (target) {
  assert.match(target, /^[a-f0-9]{64}$/);
  const raw = Buffer.from(
    JSON.stringify({
      scope: "founder-written-ur-v1",
      target,
      until: Math.floor(Date.now() / 1000) + 3600,
      course,
      unit,
      digest,
      locale: "ur",
      pages,
      files,
    }),
  );
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  console.error({ payload: raw.length });
  console.log(
    JSON.stringify({
      pin: publicKey.export({ format: "jwk" }).x,
      hash: sha(raw),
      signature: sign(null, raw, privateKey).toString("base64url"),
      raw: raw.toString("base64url"),
    }),
  );
}
