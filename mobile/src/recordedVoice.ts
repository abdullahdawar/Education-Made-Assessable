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
