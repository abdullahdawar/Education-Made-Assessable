import { verifyIndex } from "./batch.ts";
import { ensure } from "./vault.ts";
import type { Book } from "./reader.ts";
import type { Asset } from "./practiceMedia.ts";

// Selected only at build time. A file or URL cannot enable private QA.
export const batch = import.meta.env?.MODE === "founder-batch";
export const founder = batch || import.meta.env?.MODE === "founder-ios";
export const courseHash =
  "2bc34e2bba7d7174cc4e112bc4235e288386fe7f840fc6c77eb08765a8ba0cd4";
const missing =
  "e1b5d848b705d69c93d1d1a9fda8776f30dfc1441a1295de90303afaaebac9fa";
export const device = founder ? import.meta.env.VITE_FOUNDER_DEVICE : "";
export const until = founder
  ? Number(import.meta.env.VITE_FOUNDER_UNTIL)
  : Infinity;
const attestation = batch ? import.meta.env.VITE_FOUNDER_ATTESTATION : "";
export const studyScope = batch
  ? "founder-batch-v1/" + device + "/" + until + "/" + attestation
  : founder
    ? "founder-ios-g2-science-v5/" + device + "/" + until
    : "public-practice-media-v5";
export const clearance = founder ? "founder-device" : "public-practice";
export const privatePolicy = founder
  ? {
      pin: import.meta.env.VITE_FOUNDER_PIN ?? "",
      manifests: batch
        ? ([] as string[])
        : [import.meta.env.VITE_FOUNDER_MANIFEST ?? ""],
    }
  : undefined;

export async function loadIndex() {
  ensure(batch && privatePolicy);
  const index = await verifyIndex(
    import.meta.env.VITE_FOUNDER_INDEX,
    import.meta.env.VITE_FOUNDER_SIGNATURE,
    {
      device,
      until,
      attestation,
      pin: privatePolicy.pin,
      digest: import.meta.env.VITE_FOUNDER_DIGEST,
    },
  );
  privatePolicy.manifests = index.entries.map((e) => e.manifest);
  return index;
}
export function checkTarget(expected: string, actual: string, expires: number) {
  ensure(
    /^[a-f0-9]{64}$/.test(expected) &&
      expected === actual &&
      Number.isSafeInteger(expires) &&
      expires > Date.now() / 1000 &&
      expires <= Date.now() / 1000 + 7 * 86400,
  );
}

export function checkCoverage(book: Book, assets: Asset[]) {
  ensure(
    book.course === "g2-science" &&
      book.units.length === 10 &&
      assets.length === 261,
  );
  const expected = new Set<string>();
  for (const u of book.units) {
    ensure(u.pages.length === 3 && u.practice?.length === 7);
    for (const p of u.pages) {
      ensure(Object.keys(p.body).sort().join(",") === "en,ps");
      for (const track of ["en/adam", "en/bella", "ps/omnivoice-peshawari"]) {
        if (
          u.id === "animal-features" &&
          p.id === "investigate" &&
          track.startsWith("ps/")
        ) {
          ensure(p.hashes.ps === missing);
          continue;
        }
        expected.add([u.id, p.id, track].join("/"));
      }
    }
  }
  ensure(expected.size === 89);
  for (const a of assets) {
    ensure(a.clearance === "founder-device");
    if (a.mime === "audio/mpeg")
      ensure(expected.delete([a.unit, a.page, a.locale, a.voiceId].join("/")));
  }
  ensure(!expected.size);
  for (const [binding, count] of [
    ["unit", 22],
    ["worksheet", 140],
    ["activity", 10],
  ] as const)
    ensure(assets.filter((a) => a.binding === binding).length === count);
}
