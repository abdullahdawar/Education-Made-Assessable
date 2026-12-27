import { generateKeyPairSync, sign, createHash } from "node:crypto";
import { studyFixture } from "./study-fixture.js";
import { signer } from "./practice-fixture.js";
import { frameFounder } from "../tools/frame-media.mjs";
import { candidates, evidence } from "../src/batch.ts";
export const hash = (b) => createHash("sha256").update(b).digest("hex");
export function fixture(device) {
  const key = generateKeyPairSync("ed25519");
  const pin = key.publicKey.export({ format: "jwk" }).x;
  const seal = (b) =>
    sign(null, Buffer.from(b), key.privateKey).toString("base64url");
  const until = Math.floor(Date.now() / 1000) + 3600;
  const attestation = hash("Synthetic simulator QA only");
  const scope = ["founder-batch-v1", device, until, attestation].join("/");
  const samples = new Map();
  const entries = candidates.map((course) => {
    // Other slots exercise index capacity without pretending to be packages.
    const stub = hash("stub/" + course);
    if (!["g1-mathematics", "g6-urdu"].includes(course))
      return {
        course,
        revision: 1,
        units: 1,
        count: 1,
        manifest: stub,
        book: stub,
        source: stub,
        assets: stub,
        voices: stub,
        gaps: stub,
        plan: stub,
      };
    const ur = course === "g6-urdu";
    const f = studyFixture(signer(), {
      units: ur ? 1 : 13,
      worksheets: 0,
      pages: [],
      original: "test",
      mutate(book, assets, files, m) {
        book.course = m.course = course;
        book.title = ur ? "QA Urdu" : "QA Garden";
        m.keyId = "founder-batch-v1";
        m.scope = scope;
        for (const a of assets) a.clearance = "founder-device";
        for (const u of book.units) {
          delete u.practice;
          if (ur) {
            u.label = { ur: "پھول" };
            u.pages[0].body = u.pages[0].label = { ur: "یہ پھول ہے۔" };
            u.pages[0].hashes = { ur: hash(u.pages[0].body.ur) };
            u.study.illustration.alt = { ur: "سرخ پھول" };
          }
        }
      },
      encode(pack, files) {
        pack.signature = seal(Buffer.from(pack.manifest, "base64url"));
        return frameFounder(pack, files);
      },
    });
    const book = JSON.parse(Buffer.from(f.pack.course, "base64url"));
    const m = JSON.parse(Buffer.from(f.pack.manifest, "base64url"));
    const assets = m.files.slice(1);
    samples.set(course, { ...f, book, assets });
    const digests = Object.fromEntries(
      Object.entries(evidence(book, assets)).map(([k, v]) => [
        k,
        hash(JSON.stringify(v)),
      ]),
    );
    return {
      course,
      revision: book.revision,
      units: book.units.length,
      count: assets.length,
      manifest: f.digest,
      book: m.files[0].sha256,
      ...digests,
      plan: stub,
    };
  });
  const index = { version: 1, device, until, pin, attestation, entries };
  const raw = JSON.stringify(index);
  return {
    index,
    raw,
    seal,
    samples,
    pins: { device, until, pin, attestation, digest: hash(raw) },
  };
}
