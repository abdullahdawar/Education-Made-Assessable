import { privateWrittenSet } from "../src/privateWrittenSet.ts";
import { grade1Plans } from "./grade1-sidecar-plan.mjs";
// Offline, scoped simulator materialization. All inputs stay in the private directory.
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import {
  readFileSync as read,
  readdirSync as ls,
  writeFileSync as write,
} from "node:fs";
import { dirname } from "node:path";
import assert from "node:assert/strict";
import { evidence } from "../src/batch.ts";
import { frameFounder } from "./frame-media.mjs";
const [a, d] = process.argv.slice(2),
  root = a + "/output/local/",
  base = root + "ema-templates/";
const sha = (b) => createHash("sha256").update(b).digest("hex"),
  sum = (x) => sha(JSON.stringify(x)),
  json = (f) => JSON.parse(read(f)),
  save = (name, b) => write(d + "/" + name, b, { flag: "wx", mode: 0o600 });
function signer() {
  const key = generateKeyPairSync("ed25519");
  return {
    pin: key.publicKey.export({ format: "jwk" }).x,
    seal: (b) => sign(null, Buffer.from(b), key.privateKey),
  };
}
assert.equal(
  sha(read(base + "index.invalid.json")),
  "971b863ef822864f167dcc5f4dc461fac214e234a58d40ab3a0b63c4d2624b8b",
);
const mode = process.argv[5];
const combined = privateWrittenSet(mode);
const seventeen = mode === "private-seventeen-v1";
const fullLibrary = process.argv[6] === "all-originals";
assert(!process.argv[6] || (fullLibrary && seventeen));
const ten = mode === "private-ten-v1";
const expanded = mode === "private-eight-v1";
const onlyBase = process.argv[5] === "urdu-base-v2";
const grade1 = process.argv[4]
  ? grade1Plans(a, process.argv[4], onlyBase)
  : null;
if (combined)
  for (const [id, units] of grade1Plans(a, process.argv[4], true))
    grade1.set(id, units);
const rows = json(d + "/subset"),
  pages = read(d + "/subpages", "utf8");
assert.equal(
  sum(rows.map((x) => [x.course, x.unit, x.manifest, x.sha])),
  seventeen
    ? "ffbcf855d164500d0ad80aef4c775229440a28c7c5b18ba4a1aa28382e0a1656"
    : ten
      ? "ed9c5748d8e4ec9c6701e2e5b5784378f7a232a19db9ea4ad5ef498dc83afb37"
      : expanded
        ? "301e883b3dcd9e22a93e7865d1f8b44058af9f43f82b5a3391846b2c1f7703c7"
        : combined
          ? "c1a4d5782339524206ce51fb218943e06b1912cfcaea5bcf31c545eb658c7052"
          : onlyBase
            ? "745ff078b687416e831e39569ba1c4529f3ed695cad1ef3c766b4e1794afde8e"
            : grade1
              ? "67838098e0ac06c04fd646638eac199e62812c790e8120a23b219c5dcd624fdf"
              : "b6b4aca896dbee462d6e4aadd14c019cc5ac05291518094a9112b96f3b97fad9",
);
assert.equal(
  sha(pages),
  seventeen
    ? "b9782b3ee37c1f4d6d317cd6b05fd465728e2de8ce391f8b17646e1c0e99ab01"
    : ten
      ? "747b64a31676ce36f8a154c4651db4a8d45ba84ec8ef90a8112f4b22b62423aa"
      : expanded
        ? "358228327eed6f65e963b5b04b890cf18aac6c0d5b9c23dad2c0d6ad1299ff36"
        : combined
          ? "7a67e307f5853e49a4b4439ef9d74b8839e13588876409fe315050e3c8f3e5e0"
          : onlyBase
            ? "61f5cc841e1169d31bc0919e8c1e9bae7e93c87f89f9849d3460b3da41dfb4fd"
            : grade1
              ? "2147ed4fde42bc1b4c507debce6920fab76914b9ced9da3c3d5188686090036d"
              : "c71f21d3fddb0d65cbaedebb20e1dd32648dc3ea8da372e871d7177edc138db9",
);
const device = read(d + "/target", "utf8"),
  attestation = sha(read(d + "/authorization")),
  until = Math.floor(Date.now() / 1000) + 3500;
assert.match(device, /^[a-f0-9]{64}$/);
const orig = signer(),
  extra = signer(),
  pairs = [];
const index = json(base + "index.invalid.json");
Object.assign(index, { device, until, attestation, pin: orig.pin });
for (const entry of index.entries) {
  const c = entry.course,
    folder = base + c + "/",
    course = read(folder + "course.json"),
    book = JSON.parse(course),
    m = json(folder + "manifest.invalid.json");
  assert.equal(entry.book, sha(course));
  assert.equal(entry.manifest, sha(read(folder + "manifest.invalid.json")));
  m.scope = ["founder-batch-v1", device, until, attestation].join("/");
  for (const f of m.files) f.rightsExpiry = until;
  const raw = Buffer.from(JSON.stringify(m)),
    assets = m.files.slice(1);
  entry.manifest = sha(raw);
  entry.assets = sum(assets);
  entry.voices = sum(evidence(book, assets).voices);
  if (
    !fullLibrary &&
    (combined
      ? !combined.includes(c) && c !== "g3-english"
      : grade1
        ? !grade1.has(c)
        : !["g2-science", "g4-mathematics", "g3-english"].includes(c))
  )
    continue;
  const paths = new Map();
  for (const u of book.units)
    for (const f of ls(root + "ema-batch/" + c + "/" + u.id, {
      recursive: true,
      withFileTypes: true,
    }))
      if (f.isFile()) {
        const path = f.parentPath + "/" + f.name;
        paths.set(sha(read(path)), path);
      }
  const frame = frameFounder(
    {
      manifest: raw.toString("base64url"),
      signature: orig.seal(raw).toString("base64url"),
      course: course.toString("base64url"),
    },
    assets.map((x) => read(paths.get(x.sha256))),
  );
  save(c + ".ema", frame);
  console.log(c, frame.length, assets.length);
  if (c === "g3-english" || (fullLibrary && !combined.includes(c))) continue;
  const parts = [];
  const urduOnly = c === "g1-urdu";
  const units = grade1?.has(c)
    ? grade1.get(c)
    : book.units.map((u) => {
        const files = rows.filter((x) => x.course === c && x.unit === u.id);
        assert.equal(files.length, 8);
        const dir = dirname(files[0].path) + "/",
          m = json(dir + "manifest.json"),
          w = json(dir + "written.json");
        assert.equal(sha(read(dir + "manifest.json")), files[0].manifest);
        assert.equal(sha(read(dir + "written.json")), m.files.written.sha256);
        assert(
          !m.review &&
            m.status === "private-review" &&
            m.course === c &&
            m.unit === u.id,
        );
        const lessons = u.pages.map((p, i) => {
          const l = w.lessons[i],
            r = m.lessons[i];
          assert(
            l.id === p.id &&
              r.id === p.id &&
              r.source === sha(p.body.en) &&
              r.ur === sum(l),
          );
          return { id: p.id, en: p.hashes.en, body: l.body, label: l.title };
        });
        assert.equal(lessons.length, w.lessons.length);
        return {
          id: u.id,
          title: w.title,
          manifest: files[0].manifest,
          lessons,
          files: files.map((x, i) => {
            const id = i ? "homework-" + i : "notes";
            assert.equal(m.files[id].sha256, x.sha);
            const images = pages
              .trim()
              .split("\n")
              .filter((l) => l.startsWith(x.sha + " "))
              .map((l, j) => {
                const [, n, len, hash] = l.split(" "),
                  file = d + "/png/" + hash + ".png";
                assert(+n === j + 1 && sha(read(file)) === hash);
                parts.push(file);
                return { bytes: +len, sha: hash };
              });
            assert.equal(images.length, x.pages);
            return { id, original: x.sha, images };
          }),
        };
      });
  if (grade1?.has(c)) {
    assert.equal(
      sum(units),
      urduOnly
        ? "3ccb24afebf3a7a7dacbc6d220c76070e9a51ff3d54a474c330dbdf1a0c82907"
        : c === "g1-science"
          ? "537070b1bf55f151a8f493afe43df7552b64d897eca5ec8ebbeb954a13b15090"
          : "9f2398bf465d98525532ac8c5eee5aaf042a80d25a58a22442cf8d3fddb4c4fc",
    );
    for (const u of units)
      for (const f of u.files)
        for (const pic of f.images) {
          const file = d + "/png/" + pic.sha + ".png";
          assert.equal(sha(read(file)), pic.sha);
          parts.push(file);
        }
  }
  const body = Buffer.from(
    JSON.stringify({
      ...(urduOnly
        ? {
            book: json(root + "g1-urdu-review-v2.json").courses.find(
              (r) => r.course === c,
            ).reviewRevision,
          }
        : {}),
      scope: urduOnly ? "founder-urdu-base-v2" : "founder-urdu-pages-v1",
      device,
      until,
      course: c,
      base: entry.manifest,
      revision: urduOnly ? 2 : 1,
      locale: "ur",
      units,
    }),
  );
  const signing = combined ? signer() : extra;
  const head = Buffer.concat([signing.seal(body), body]),
    prefix = Buffer.alloc(8);
  prefix.write("URP1");
  prefix.writeUInt32BE(head.length, 4);
  const path = d + "/" + c + ".urp";
  save(c + ".urp", Buffer.concat([prefix, head]));
  for (const part of parts) write(path, read(part), { flag: "a" });
  const bytes = read(path).length;
  console.log(c, parts.length, bytes, head.length);
  pairs.push({
    ...(combined ? { pin: signing.pin } : {}),
    base: entry.manifest,
    target: sha(head),
    course: c,
    bytes,
  });
}
const raw = JSON.stringify(index);
save(
  "env",
  Object.entries({
    DEVICE: device,
    UNTIL: until,
    PIN: orig.pin,
    ATTESTATION: attestation,
    INDEX: raw,
    DIGEST: sha(raw),
    SIGNATURE: orig.seal(raw).toString("base64url"),
    ...(grade1
      ? {
          WRITTEN_SET: combined
            ? mode
            : onlyBase
              ? "urdu-base-v2"
              : "grade1-review-v2",
        }
      : {}),
    SIDECARS: JSON.stringify(
      combined ? { version: 1, pairs } : { pin: extra.pin, pairs },
    ),
  })
    .map(([k, v]) => "export VITE_FOUNDER_" + k + "='" + v + "'")
    .join("\n"),
);
