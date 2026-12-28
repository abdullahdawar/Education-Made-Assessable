import { writtenRevision } from "./written.ts";
import { clearance } from "./founder.ts";
import { voiceName } from "./recordedVoice.ts";
import { ensure, hash } from "./vault.ts";
import type { Book } from "./reader.ts";
import type { Asset } from "./practiceMedia.ts";

export const gray = "application/vnd.ema.gray-gzip";
export async function pixels(data: Blob, color = false) {
  const stream = data
    .stream()
    .pipeThrough(new DecompressionStream("gzip"))
    .getReader();
  const out = new Uint8Array(color ? 768 * 432 * 3 : 1024 * 1448);
  let pos = 0;
  try {
    for (;;) {
      const { value, done } = await stream.read();
      if (done) break;
      ensure(pos + value.length <= out.length);
      out.set(value, pos);
      pos += value.length;
    }
    ensure(pos === out.length);
    return out;
  } finally {
    await stream.cancel().catch(() => {});
  }
}

// Tag-free MPEG-2 layer III mono, 24 kHz. Require complete contiguous frames.
export function speech(b: Uint8Array) {
  const rates = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  let i = 0,
    n = 0;
  while (i < b.length) {
    const rate = rates[b[i + 2] >>> 4];
    ensure(
      i + 4 <= b.length &&
        b[i] === 255 &&
        (b[i + 1] & 254) === 242 &&
        rate &&
        (b[i + 2] & 12) === 4 &&
        b[i + 3] >>> 6 === 3 &&
        (b[i + 3] & 3) !== 2,
    );
    i += rate * 3 + ((b[i + 2] >>> 1) & 1);
    n++;
  }
  ensure(i === b.length && n >= 3 && n <= 25000);
}
export async function previewBinding(book: Book, a: Asset, voices = false) {
  const unit = book.units.find((u) => u.id === a.unit);
  const audio = a.mime === "audio/mpeg";
  const common =
    "binding bytes clearance locale mime page path rightsExpiry sha256 source unit";
  const keys = audio
    ? common + (voices ? " voiceId" : "")
    : common + " original number count";
  ensure(
    Object.keys(a).sort().join(" ") === keys.split(" ").sort().join(" ") &&
      unit &&
      typeof a.unit === "string" &&
      /^[a-z0-9_-]+$/.test(a.unit) &&
      typeof a.locale === "string" &&
      ["en", "ur", "ps"].includes(a.locale) &&
      a.clearance === clearance &&
      a.rightsExpiry > Date.now() / 1000 &&
      a.bytes <= 2097152,
  );
  if (audio) {
    if (voices) ensure(voiceName(a.locale, a.voiceId));
    const p = unit.pages.find((p) => p.id === a.page);
    ensure(
      a.binding === "lesson" &&
        p &&
        /^[a-z0-9_-]+$/.test(a.page) &&
        p.body[a.locale] &&
        p.hashes[a.locale] === a.source &&
        a.path ===
          [
            "speech",
            a.unit,
            a.page,
            (voices ? a.locale + "/" + a.voiceId : a.locale) + ".mp3",
          ].join("/"),
    );
  } else {
    ensure(
      a.mime === gray &&
        a.binding === "unit" &&
        a.page === "" &&
        typeof a.original === "string" &&
        /^[a-f0-9]{64}$/.test(a.original) &&
        Number.isInteger(a.number) &&
        Number.isInteger(a.count) &&
        a.number! >= 1 &&
        a.number! <= a.count! &&
        a.count! <= (writtenRevision(book) && a.locale === "ur" ? 7 : 5) &&
        a.path === ["notes", a.unit, a.locale, a.number + ".grayz"].join("/"),
    );
    const rows = unit.pages.map((p) => {
      ensure(p.body[a.locale]);
      return [p.id, p.hashes[a.locale]];
    });
    ensure(a.source === (await hash(JSON.stringify(rows))));
  }
}
export function completePages(assets: Asset[]) {
  for (const a of assets.filter((a) => a.binding === "unit")) {
    const group = assets.filter(
      (b) => b.unit === a.unit && b.locale === a.locale && b.binding === "unit",
    );
    ensure(
      group.length === a.count &&
        group.every((b) => b.count === a.count && b.original === a.original) &&
        new Set(group.map((b) => b.number)).size === a.count,
    );
  }
}
