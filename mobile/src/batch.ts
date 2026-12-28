import { writtenBuild } from "./written.ts";
import registry from "./courseRegistry.json" with { type: "json" };
import { ensure, hash, dec, utf } from "./vault.ts";
import type { Book } from "./reader.ts";
import type { Asset } from "./practiceMedia.ts";

export const candidates = Object.keys(registry)
  .filter((k) => registry[k as keyof typeof registry] === "review-required")
  .sort();
const digest = (s: unknown) =>
  typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
type Entry = {
  course: string;
  revision: number;
  manifest: string;
  book: string;
  source: string;
  assets: string;
  voices: string;
  gaps: string;
  plan: string;
  units: number;
  count: number;
};
type Index = {
  version: number;
  device: string;
  until: number;
  pin: string;
  attestation: string;
  entries: Entry[];
};
function exact(o: object, keys: string) {
  ensure(Object.keys(o).sort().join(" ") === keys);
}
export async function verifyIndex(
  raw: string,
  signature: string,
  pins: {
    device: string;
    until: number;
    pin: string;
    attestation: string;
    digest: string;
  },
): Promise<Index> {
  ensure(
    typeof raw === "string" &&
      raw.length <= 32768 &&
      digest(pins.attestation) &&
      digest(pins.device) &&
      digest(pins.digest) &&
      (await hash(raw)) === pins.digest,
  );
  const key = await crypto.subtle.importKey(
    "raw",
    dec(pins.pin),
    "Ed25519",
    false,
    ["verify"],
  );
  ensure(
    /^[A-Za-z0-9_-]{86}$/.test(signature) &&
      (await crypto.subtle.verify("Ed25519", key, dec(signature), utf(raw))),
  );
  const index: Index = JSON.parse(raw);
  exact(index, "attestation device entries pin until version");
  ensure(
    JSON.stringify(index) === raw &&
      index.version === (writtenBuild ? 2 : 1) &&
      index.pin === pins.pin &&
      index.device === pins.device &&
      index.attestation === pins.attestation &&
      index.until === pins.until &&
      Number.isSafeInteger(index.until) &&
      index.until > Date.now() / 1000 &&
      index.until <= Date.now() / 1000 + 604800,
  );
  ensure(
    Array.isArray(index.entries) &&
      index.entries.length === (writtenBuild ? 2 : 33) &&
      candidates.length === 33,
  );
  const seen = new Set<string>();
  for (const [i, e] of index.entries.entries()) {
    exact(
      e,
      "assets book count course gaps manifest plan revision source units voices",
    );
    ensure(
      (writtenBuild
        ? e.course === "g4-mathematics" &&
          e.revision === i + 1 &&
          e.units === 10 &&
          e.count === (i ? 403 : 272) &&
          e.book ===
            (i
              ? "72f5e950dd92cda02ebc36978914f77f66b18d1e75196325c67ab808d1ee13d4"
              : "1e6614f3a59995596b9128e88017f7b813a9ec69f59f76a5954bde5389d8eb6c") &&
          e.plan ===
            "c6baa306f34162ae5ef6d8033695cce239ad506d3ea73dd37a800a0bfb79c87f"
        : e.course === candidates[i]) &&
        Number.isSafeInteger(e.revision) &&
        e.revision > 0 &&
        Number.isInteger(e.units) &&
        e.units >= 1 &&
        e.units <= 13 &&
        Number.isInteger(e.count) &&
        e.count >= 1 &&
        e.count <= (writtenBuild ? 403 : 384) &&
        [
          e.manifest,
          e.book,
          e.source,
          e.assets,
          e.voices,
          e.gaps,
          e.plan,
        ].every(digest) &&
        !seen.has(e.manifest),
    );
    seen.add(e.manifest);
  }
  return index;
}
export const textHoles: Record<string, number[]> = {
  "urdu-01-listen": [1],
  "urdu-02-first-letters": [1],
  "urdu-03-later-letters": [0, 1],
  "urdu-04-joining": [0, 1],
  "urdu-06-blend": [0, 1],
  "urdu-07-word-meanings": [1],
  "urdu-08-sentences": [1],
  "urdu-09-picture-story": [0],
  "urdu-10-read-aloud": [0, 1, 2],
  "urdu-11-signs-and-numbers": [0, 1, 2],
  "urdu-12-write-and-share": [0, 1],
};
export function holes(course: string, unit: string) {
  return course === "g1-urdu" && Object.hasOwn(textHoles, unit)
    ? textHoles[unit]
    : [];
}
export function evidence(book: Book, assets: Asset[]) {
  const source = [],
    gaps: string[][] = [],
    voices = assets.filter((a) => a.binding === "lesson");
  const remaining = new Set(voices.map((a) => a.path));
  ensure(remaining.size === voices.length);
  for (const u of book.units) {
    for (const pos of holes(book.course, u.id))
      gaps.push([u.id, String(pos), "ur", "text"]);
    if (book.course !== "g2-science")
      for (const r of u.practice ?? [])
        source.push([u.id, r.activity, r.id, r.source, r.resourceId ?? null]);
    for (const p of u.pages) {
      source.push([u.id, p.id, p.hashes]);
      for (const [locale, ids] of [
        ["en", ["adam", "bella"]],
        ["ps", ["omnivoice-peshawari"]],
      ] as const)
        if (p.body[locale])
          for (const id of ids) {
            const path = ["speech", u.id, p.id, locale, id + ".mp3"].join("/");
            if (!remaining.delete(path)) gaps.push([u.id, p.id, locale, id]);
          }
    }
  }
  ensure(!remaining.size);
  return { source, assets, voices, gaps };
}
export async function checkEntry(
  entry: Entry | undefined,
  book: Book,
  assets: Asset[],
  manifest: string,
  courseDigest: string,
) {
  ensure(
    entry &&
      entry.course === book.course &&
      entry.manifest === manifest &&
      entry.book === courseDigest &&
      entry.revision === book.revision &&
      entry.units === book.units.length &&
      entry.count === assets.length,
  );
  const ev = evidence(book, assets);
  for (const k of ["source", "assets", "voices", "gaps"] as const)
    ensure((await hash(JSON.stringify(ev[k]))) === entry[k]);
  if (book.course === "g1-urdu")
    ensure(
      book.units.length === 12 &&
        book.units.flatMap((u) => u.pages).length === 8 &&
        Object.keys(textHoles).every((id) =>
          book.units.some((u) => u.id === id),
        ),
    );
}
