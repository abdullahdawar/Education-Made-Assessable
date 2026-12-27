import {
  canonical,
  reviewable,
  maxTransport,
  maxCatalogBytes,
} from "./courseRegistry.ts";
import { dec, enc, ensure, utf } from "./vault.ts";
import { json } from "./packages.ts";
import type { PracticePolicy } from "./localPractice.ts";
const hex = /^[a-f0-9]{64}$/;
export type Offer = {
  course: string;
  revision: number;
  expires: number;
  sha256: string;
  manifestSha256: string;
  bytes: number;
};
export function originOK(origin: string) {
  try {
    return origin.startsWith("https://") && new URL(origin).origin === origin;
  } catch {
    return false;
  }
}
export function valid(a: Offer) {
  ensure(
    Object.keys(a).sort().join(" ") ===
      "bytes course expires manifestSha256 revision sha256" &&
      canonical(a.course) &&
      typeof a.sha256 === "string" &&
      hex.test(a.sha256) &&
      typeof a.manifestSha256 === "string" &&
      hex.test(a.manifestSha256) &&
      Number.isSafeInteger(a.revision) &&
      a.revision > 0 &&
      Number.isSafeInteger(a.expires) &&
      Number.isSafeInteger(a.bytes) &&
      a.bytes >= 8 &&
      a.bytes <= maxTransport,
  );
}

export type Public6 = { origin: string; offers: ReadonlyMap<string, Offer> };
export function matches(p: Public6, a: Offer) {
  const row = p.offers.get(a.course);
  return (
    !!row &&
    row.course === a.course &&
    row.bytes === a.bytes &&
    row.revision === a.revision &&
    row.sha256 === a.sha256 &&
    row.manifestSha256 === a.manifestSha256 &&
    row.expires === a.expires
  );
}
// Undefined means legacy settings. An incomplete or mixed release stays locked.
export function configure6(
  origin = "",
  pin = "",
  raw = "",
  school = "",
  mixed = false,
): PracticePolicy | undefined {
  if (!origin && !pin && !raw) return;
  try {
    ensure(
      !mixed &&
        originOK(origin) &&
        (!school || enc(dec(school)) !== pin) &&
        /^[a-zA-Z0-9_-]{43}$/.test(pin) &&
        enc(dec(pin)) === pin &&
        dec(pin).some(Boolean),
    );
    ensure(raw.length <= 65536);
    const entries: Offer[] = json(utf(raw));
    ensure(
      Array.isArray(entries) && entries.length > 0 && entries.length <= 32,
    );
    const offers = new Map<string, Offer>();
    let bytes = 0;
    for (const a of entries) {
      valid(a);
      ensure(
        reviewable(a.course) &&
          a.course !== "g1-mathematics" &&
          !offers.has(a.course),
      );
      offers.set(a.course, Object.freeze(a));
      bytes += a.bytes;
    }
    const manifests = entries.map((a) => a.manifestSha256);
    ensure(
      bytes <= maxCatalogBytes &&
        new Set(manifests).size === entries.length &&
        new Set(entries.map((a) => a.sha256)).size === entries.length,
    );
    return { pin, manifests, public6: { origin, offers } };
  } catch {
    return { pin: "", manifests: [] };
  }
}
