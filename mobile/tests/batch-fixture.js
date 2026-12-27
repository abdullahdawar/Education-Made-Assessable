import { generateKeyPairSync, sign, createHash } from "node:crypto";
import { original } from "../tools/batch-practice.mjs";
import { studyFixture } from "./study-fixture.js";
import { signer } from "./practice-fixture.js";
import { frameFounder } from "../tools/frame-media.mjs";
import { candidates, evidence } from "../src/batch.ts";
export const hash = (b) => createHash("sha256").update(b).digest("hex");
export function fixture(device, practice = false) {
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
    const additional =
      practice && ["g3-english", "g2-pakistan-studies"].includes(course);
    if (!additional && !["g1-mathematics", "g6-urdu"].includes(course))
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
      units: ur || additional ? 1 : 13,
      worksheets: 0,
      pages: [],
      original: "test",
      mutate(book, assets, files, m) {
        book.course = m.course = course;
        book.title = ur ? "QA Urdu" : "QA Garden";
        m.files[0].rightsExpiry = until;
        if (additional)
          book.title = course === "g3-english" ? "Plain QA" : "Picture QA";
        m.keyId = "founder-batch-v1";
        m.scope = scope;
        for (const a of assets) a.clearance = "founder-device";
        for (const u of book.units) {
          delete u.practice;
          if (additional) {
            const picture = course === "g2-pakistan-studies";
            const local = (en, ps) => (picture ? { en, ps } : { en });
            if (picture) {
              u.pages[0].body.ps = "ګل";
              u.pages[0].hashes.ps = hash("ګل");
              u.study.illustration.alt.ps = "سور ګل";
            }
            const raw = {
              id: "round-1",
              prompt: local(
                picture ? "How many leaves?" : "Which word is a colour?",
                "څو پاڼې دي؟",
              ),
              hint: local(
                picture ? "Count the green leaves." : "Think of the sky.",
                "شنې پاڼې وشمېرئ.",
              ),
              choices: [
                { id: "a", label: local(picture ? "Two" : "Blue", "دوه") },
                { id: "b", label: local(picture ? "Three" : "Book", "درې") },
              ],
              answer: "a",
            };
            if (picture) {
              raw.resourceId = "plant";
              raw.explanation = local("Two green leaves.", "دوه شنې پاڼې.");
            }
            const packet = {
              activity: "garden",
              id: raw.id,
              source: hash(JSON.stringify(raw)),
            };
            if (picture) {
              packet.resourceId = "plant";
              packet.row = {
                id: raw.id,
                prompt: raw.prompt,
                hint: raw.hint,
                explain: raw.explanation,
                tiles: raw.choices.map((c) => c.label),
                take: 1,
                solution: [0],
                resourceId: "plant",
              };
            } else packet.reasons = ["missing-explanation"];
            u.practice = [original(packet, raw)];
          }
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
