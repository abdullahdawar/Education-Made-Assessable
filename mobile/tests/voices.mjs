import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { voiceName } from "../src/recordedVoice.ts";
import { previewBinding } from "../src/preview.ts";
import { voiceFixture } from "./voice-fixture.js";
import { signer } from "./practice-fixture.js";
import { importPractice } from "../src/localPractice.ts";
import { vault } from "../src/vault.ts";

test("production voice metadata allows exact identity, locale and source only", async () => {
  // No recording, package or claim of speaker identity is created here.
  const hash = "1".repeat(64);
  const book = {
    units: [
      {
        id: "seeds",
        pages: [
          {
            id: "read",
            body: { en: "English", ps: "پښتو", ur: "اردو" },
            hashes: { en: hash, ps: hash, ur: hash },
          },
        ],
      },
    ],
  };
  for (const [locale, voiceId, label] of [
    ["en", "bella", "Bella"],
    ["en", "adam", "Adam"],
    ["ps", "omnivoice-peshawari", "OmniVoice Peshawari"],
  ]) {
    assert.equal(voiceName(locale, voiceId), label);
    const a = {
      locale,
      voiceId,
      source: hash,
      unit: "seeds",
      page: "read",
      path: "speech/seeds/read/" + locale + "/" + voiceId + ".mp3",
      mime: "audio/mpeg",
      binding: "lesson",
      bytes: 10,
      sha256: hash,
      clearance: "public-practice",
      rightsExpiry: Math.floor(Date.now() / 1000) + 3600,
    };
    await previewBinding(book, a, true);
    await assert.rejects(previewBinding(book, a, false));
    for (const other of ["en", "ps", "ur"].filter((l) => l !== locale)) {
      assert.equal(voiceName(other, voiceId), undefined);
      await assert.rejects(
        previewBinding(
          book,
          {
            ...a,
            locale: other,
            path: "speech/seeds/read/" + other + "/" + voiceId + ".mp3",
          },
          true,
        ),
      );
    }
    const legacy = { ...a, path: "speech/seeds/read/" + locale + ".mp3" };
    delete legacy.voiceId;
    await previewBinding(book, legacy, false);
    await assert.rejects(previewBinding(book, legacy, true));
    for (const edit of [
      { source: "b".repeat(64) },
      { voiceId: "qa-one" },
      { voiceId: "qa-two" },
      { voiceId: "Bella" },
      { voiceId: "device" },
      { voiceId: "" },
      { voiceId: null },
      { path: legacy.path },
      { clearance: "held" },
    ]) {
      await assert.rejects(previewBinding(book, { ...a, ...edit }, true));
    }
  }
});
test("synthetic EMA4 identities are not admitted in standard mode even under an approved test key", async () => {
  const s = signer(),
    v = await vault("voice-check", "synthetic test phrase", "practice");
  const frame = Buffer.alloc(192);
  frame.set([255, 243, 132, 196]);
  const f = voiceFixture(s, [Buffer.concat([frame, frame, frame])]);
  await assert.rejects(
    importPractice(v, new Blob([f.bytes]), {
      pin: s.pin,
      manifests: [f.digest],
    }),
  );
  assert.deepEqual(v.state.books, {});
});
