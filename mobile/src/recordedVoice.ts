import type { Asset, Media } from "./practiceMedia.ts";
import type { Book } from "./reader.ts";
import type { Locale } from "./vault.ts";

// Build-time only. Neither a signed file nor a catalog can opt into QA names.
export function voiceName(locale: Locale, id: unknown): string | undefined {
  if (import.meta.env?.MODE === "voice-qa") {
    if (locale === "en" && id === "qa-one") return "Synthetic test 1";
    if (locale === "en" && id === "qa-two") return "Synthetic test 2";
    return;
  }
  if (locale === "en" && id === "bella") return "Bella";
  if (locale === "en" && id === "adam") return "Adam";
  if (locale === "ps" && id === "omnivoice-peshawari")
    return "OmniVoice Peshawari";
}

type RecordingProps = { book: Book; media: Media; asset: Asset };
export function sameRecording(previous: RecordingProps, next: RecordingProps) {
  // Vault edits clone the book and media descriptor. A preference or bookmark
  // save must not revoke a playing recording's object URL.
  const a = previous.asset,
    b = next.asset;
  if (
    a.mime !== "audio/mpeg" ||
    b.mime !== "audio/mpeg" ||
    previous.media.id !== next.media.id ||
    previous.media.key !== next.media.key ||
    previous.media.voices !== next.media.voices ||
    previous.book.course !== next.book.course ||
    previous.book.revision !== next.book.revision ||
    b.rightsExpiry <= Date.now() / 1000 ||
    JSON.stringify(a) !== JSON.stringify(b)
  )
    return false;
  const page = (book: Book) =>
    book.units.find((u) => u.id === b.unit)?.pages.find((p) => p.id === b.page);
  const before = page(previous.book),
    after = page(next.book);
  return (
    !!before &&
    !!after &&
    before.body[b.locale] === after.body[b.locale] &&
    before.hashes[b.locale] === b.source &&
    after.hashes[b.locale] === b.source
  );
}
