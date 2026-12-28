// Run only in a private simulator workspace after offline source comparison.
import {
  readFileSync as read,
  writeFileSync as write,
  readdirSync as ls,
} from "node:fs";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import assert from "node:assert/strict";
import { evidence } from "../src/batch.ts";
import { frameFounder } from "./frame-media.mjs";
const [a, out] = process.argv.slice(2),
  course = "g4-mathematics",
  base = a + "/output/local/",
  src = base + "ema-templates/" + course + "/",
  media = base + "ema-batch/" + course + "/";
const sha = (b) => createHash("sha256").update(b).digest("hex"),
  sum = (o) => sha(JSON.stringify(o)),
  json = (f) => JSON.parse(read(f));
const device = read(out + "/target", "utf8"),
  attestation = sha(read(out + "/authorization"));
assert.match(device, /^[a-f0-9]{64}$/);
const until = Math.floor(Date.now() / 1000) + 3500;
const original = read(src + "course.json"),
  template = read(src + "manifest.invalid.json");
assert.equal(
  sha(original),
  "1e6614f3a59995596b9128e88017f7b813a9ec69f59f76a5954bde5389d8eb6c",
);
assert.equal(
  sha(template),
  "7a9dea3fae6bd8274fff962828a22bc6b72b53d7e69eb89719b43e390fffe491",
);
const root = (id) => out + "/pages/" + id + "/";
const units = JSON.parse(original).units.map((u) =>
  json(root(u.id) + "unit.json"),
);
const plan = sum(units.map((u) => u.digest));
assert.equal(
  plan,
  "c6baa306f34162ae5ef6d8033695cce239ad506d3ea73dd37a800a0bfb79c87f",
);
assert.equal(
  sum(units),
  "65037d8b7f7d83be76cc9c7fe5812be18cb73cc63be9c3cf2af01837c530a8d2",
);
const paths = new Map();
for (const u of units)
  for (const f of ls(media + u.unit, { recursive: true, withFileTypes: true }))
    if (f.isFile()) {
      const path = f.parentPath + "/" + f.name;
      paths.set(sha(read(path)), path);
    }
const key = generateKeyPairSync("ed25519"),
  pin = key.publicKey.export({ format: "jwk" }).x,
  seal = (b) =>
    sign(null, Buffer.from(b), key.privateKey).toString("base64url");
const entries = [];
for (const revision of [1, 2]) {
  const b = JSON.parse(original),
    m = JSON.parse(template);
  m.scope = ["founder-batch-v1", device, until, attestation].join("/");
  b.revision = m.revision = revision;
  if (revision === 2)
    for (const [i, u] of b.units.entries()) {
      const t = units[i];
      assert.equal(t.unit, u.id);
      u.label.ur = t.title;
      for (const [j, p] of u.pages.entries()) {
        const q = t.pages[j];
        assert.equal(q.id, p.id);
        for (const l of ["en", "ps"]) assert.equal(p.body[l], q.body[l]);
        for (const k of ["body", "label", "hashes"]) p[k].ur = q[k].ur;
      }
      for (const [n, f] of t.files.entries()) {
        const id = "review-" + f.id;
        if (n)
          u.study.worksheets.push({
            id,
            locale: "ur",
            page: "",
            original: f.original,
            count: 1,
          });
        for (const [k, img] of f.images.entries()) {
          const number = k + 1;
          paths.set(img.sha256, root(u.id) + f.id + "-" + number + ".grayz");
          m.files.push({
            ...img,
            unit: u.id,
            mime: "application/vnd.ema.gray-gzip",
            number,
            count: f.images.length,
            page: "",
            locale: "ur",
            original: f.original,
            clearance: "founder-device",
            ...(n
              ? {
                  binding: "worksheet",
                  resourceId: id,
                  path: "worksheets/" + u.id + "/ur/" + id + "/1.grayz",
                }
              : {
                  binding: "unit",
                  source: sum(u.pages.map((p) => [p.id, p.hashes.ur])),
                  path: "notes/" + u.id + "/ur/" + number + ".grayz",
                }),
          });
        }
      }
    }
  const body = revision === 1 ? original : Buffer.from(JSON.stringify(b)),
    book = sha(body);
  Object.assign(m.files[0], { bytes: body.length, sha256: book });
  for (const f of m.files) {
    f.rightsExpiry = until;
    if (["activity", "worksheet"].includes(f.binding)) f.source = book;
  }
  const assets = m.files.slice(1),
    raw = Buffer.from(JSON.stringify(m)),
    ev = evidence(b, assets);
  const frame = frameFounder(
    {
      manifest: raw.toString("base64url"),
      signature: seal(raw),
      course: body.toString("base64url"),
    },
    assets.map((x) => read(paths.get(x.sha256))),
  );
  write(out + "/" + revision + ".ema", frame, { flag: "wx", mode: 0o600 });
  console.log(
    revision,
    frame.length,
    raw.length,
    assets.length,
    ev.gaps.length,
  );
  entries.push({
    course,
    revision,
    manifest: sha(raw),
    book,
    plan,
    units: 10,
    count: assets.length,
    ...Object.fromEntries(Object.entries(ev).map(([k, v]) => [k, sum(v)])),
  });
}
const index = JSON.stringify({
  version: 2,
  device,
  until,
  pin,
  attestation,
  entries,
});
write(
  out + "/env",
  Object.entries({
    WRITTEN: "g4-mathematics-v2",
    DEVICE: device,
    UNTIL: until,
    PIN: pin,
    ATTESTATION: attestation,
    INDEX: index,
    DIGEST: sha(index),
    SIGNATURE: seal(index),
  })
    .map(([k, v]) => "export VITE_FOUNDER_" + k + "='" + v + "'")
    .join("\n"),
  { flag: "wx", mode: 0o600 },
);
