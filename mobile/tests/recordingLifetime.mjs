import test from "node:test";
import assert from "node:assert/strict";
import { sameRecording } from "../src/recordedVoice.ts";

test("a saved preference retains the active recording only for the same authenticated media and lesson", () => {
  const asset = {
    mime: "audio/mpeg",
    unit: "first",
    page: "a",
    locale: "en",
    voiceId: "bella",
    path: "voice",
    sha256: "file",
    source: "source",
    rightsExpiry: Date.now() / 1000 + 600,
  };
  const current = {
    asset,
    media: { assets: [asset], id: "one", key: "test", voices: true },
    book: {
      course: "course",
      revision: 1,
      units: [
        {
          id: "first",
          pages: [{ id: "a", body: { en: "hello" }, hashes: { en: "source" } }],
        },
      ],
    },
  };
  assert(sameRecording(current, structuredClone(current)));
  for (const change of [
    (x) => (x.media.id = "two"),
    (x) => (x.media.key = "other"),
    (x) => (x.media.voices = false),
    (x) => (x.book.course = "other"),
    (x) => x.book.revision++,
    (x) => (x.book.units[0].pages[0].body.en = "changed"),
    (x) => (x.book.units[0].pages[0].hashes.en = "changed"),
    (x) => (x.asset.locale = "ps"),
    (x) => (x.asset.page = "b"),
    (x) => (x.asset.voiceId = "adam"),
    (x) => (x.asset.sha256 = "other"),
    (x) => (x.asset.path = "other"),
  ]) {
    const next = structuredClone(current);
    change(next);
    assert(!sameRecording(current, next));
  }
  asset.rightsExpiry = 1;
  assert(!sameRecording(current, structuredClone(current)));
});
