import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { frame } from "../tools/frame-media.mjs";
const hash = (b) => createHash("sha256").update(b).digest("hex");
function garden(n) {
  const rgb = Buffer.alloc(768 * 432 * 3);
  function oval(x, y, w, h, c) {
    for (let j = Math.max(0, y - h); j <= Math.min(431, y + h); j++)
      for (let i = Math.max(0, x - w); i <= Math.min(767, x + w); i++)
        if (((i - x) / w) ** 2 + ((j - y) / h) ** 2 <= 1)
          rgb.writeUIntBE(c, 3 * (j * 768 + i), 3);
  }
  oval(384, 216, 800, 800, 0xd6efff);
  oval(630, 92, 60, 60, 0xffbe22);
  oval(384, 460, 660, 112, 0x91cd67);
  const x = 270 + n * 14;
  oval(x, 277, 13, 121, 0x196742);
  oval(x - 70, 294, 74, 32, 0x288350);
  oval(x + 70, 260, 74, 32, 0x288350);
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3;
    oval(
      x + Math.round(63 * Math.sin(t)),
      137 + Math.round(63 * Math.cos(t)),
      44,
      44,
      0xd53248,
    );
  }
  oval(x, 137, 45, 45, 0xffc639);
  return rgb;
}
const tasks = [
  ["How many leaves can you see?", "Two", "Three"],
  ["What colour are the petals?", "Red", "Blue"],
  ["Which object is in the sky?", "Sun", "Moon"],
  ["Which part holds the flower up?", "Stem", "Petal"],
  ["What colour are the leaves?", "Green", "Purple"],
  ["What shape is the sun?", "Circle", "Square"],
  ["What grows above the stem?", "Flower", "Rock"],
];
export function studyFixture(
  key,
  {
    original,
    pages,
    units = 1,
    worksheets = 1,
    revision = 6,
    encode = frame,
    mutate = () => {},
  },
) {
  const files = [],
    descriptors = [];
  const compressed = pages.map((b) => gzipSync(b));
  const item = key.make(revision, (book, m) => {
    m.scope = "public-practice-media-v5";
    const sample = book.units[0];
    book.units = Array.from({ length: units }, (_, i) => {
      const u = structuredClone(sample);
      u.id = "garden-" + (i + 1);
      u.label = { en: "Garden " + (i + 1) };
      u.pages[0].body = { en: "Look at the flower." };
      u.pages[0].hashes = { en: hash(u.pages[0].body.en) };
      const pic = garden(i);
      const picture = {
        id: "plant",
        original: hash(Buffer.concat([Buffer.from("P6\n768 432\n255\n"), pic])),
        alt: {
          en: "A red flower with two green leaves on a stem under a round yellow sun.",
        },
      };
      u.study = { illustration: picture, worksheets: [] };
      u.practice = tasks.map(([prompt, yes, no], j) => ({
        id: "round-" + (j + 1),
        resourceId: picture.id,
        prompt: { en: prompt },
        take: 1,
        tiles: (j % 2 ? [no, yes] : [yes, no]).map((en) => ({ en })),
        solution: [j % 2],
        hint: { en: "Look closely at the garden." },
        explain: { en: yes + "." },
      }));
      files.push(gzipSync(pic));
      descriptors.push({
        binding: "activity",
        resourceId: picture.id,
        unit: u.id,
        original: picture.original,
        path: "pictures/" + u.id + "/plant.rgbz",
        mime: "application/vnd.ema.rgb-gzip",
      });
      for (let j = 1; j <= worksheets; j++) {
        const w = {
          id: "homework-" + j,
          locale: "en",
          original: hash(original),
          page: j === 1 ? "read" : "",
          count: pages.length,
        };
        u.study.worksheets.push(w);
        compressed.forEach((file, k) => {
          files.push(file);
          descriptors.push({
            binding: "worksheet",
            resourceId: w.id,
            unit: u.id,
            original: w.original,
            locale: w.locale,
            page: w.page,
            number: k + 1,
            count: w.count,
            path: ["worksheets", u.id, w.locale, w.id, k + 1 + ".grayz"].join(
              "/",
            ),
            mime: "application/vnd.ema.gray-gzip",
          });
        });
      }
      return u;
    });
    m.units = book.units.map((u) => ({ id: u.id, forms: [] }));
    mutate(book, descriptors, files, m);
    const source = hash(JSON.stringify(book));
    descriptors.forEach((asset, i) =>
      m.files.push({
        source,
        rightsExpiry: m.files[0].rightsExpiry,
        clearance: "public-practice",
        ...asset,
        bytes: files[i].length,
        sha256: hash(files[i]),
      }),
    );
  });
  return { ...item, bytes: encode(item.pack, files) };
}

// Synthetic-only QA. No source labels, solution or artwork from the curriculum.
export function orderedFixture(key, settings, change = () => {}) {
  return studyFixture(key, {
    ...settings,
    mutate(book, assets, files, m) {
      const u = book.units[0],
        old = u.id;
      u.id = m.units[0].id = "animal-features";
      u.label.en = "Synthetic garden";
      u.study.illustration.id = "review-illustration";
      for (const r of u.practice) r.resourceId = u.study.illustration.id;
      for (const a of assets) {
        a.unit = u.id;
        a.path = a.path.replace("/" + old + "/", "/" + u.id + "/");
        if (a.binding === "activity") {
          a.resourceId = u.study.illustration.id;
          a.path = "pictures/" + u.id + "/" + a.resourceId + ".rgbz";
        }
      }
      Object.assign(u.practice[4], {
        prompt: { en: "Pick these in order: sun, petal, stem, leaf." },
        tiles: ["Leaf", "Stem", "Cloud", "Sun", "Petal"].map((en) => ({ en })),
        take: 4,
        solution: [3, 4, 1, 0],
        hint: { en: "Start with the sun." },
        explain: { en: "Sun, petal, stem, leaf." },
      });
      change(book, assets, files, m);
    },
  });
}
