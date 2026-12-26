# EMA4 recorded voice contract · Stream B

Client baseline 06ac531a57b23e2cb4baa47c42b853222b5cb5bf. Stream C 2e6ee05bc24110d7c1d0f71073f02c59c2865684 accepts EMA3 only. This checkpoint covers client admission and playback. Neither QA builds nor inventory files are release inputs.

## C compatibility change

1. Dispatch on ASCII EMA4 and require the exact signed scope public-practice-media-v4. Keep EMA3 paired only with public-practice-media-v3. Do not allow voiceId on any EMA3 file. Preserve EMA2 client validation separately. The same uint32 big-endian header length, three-field envelope, unpadded base64url, Ed25519 signature over exact manifest bytes, schema 1, minimumReader 1, keyId pilot, digest approval and [EMA3 bounds](practice-preview.md) apply. Course revision must advance for replacements.
2. Keep course.json first. Keep unit notes unchanged. Reject voiceId even if null on non-audio items. Each EMA4 recording has exactly the following keys. All are required.
   - binding equals lesson, clearance equals public-practice, mime equals audio/mpeg.
   - unit and page are exact lowercase IDs matching the signed reader, locale is the exact body language and source is lowercase SHA-256 of its exact UTF-8 text.
   - voiceId is case-sensitive and must match the table below. path equals speech/{unit}/{page}/{locale}/{voiceId}.mp3.
   - bytes, sha256 and rightsExpiry describe the exact tag-free mono 24 kHz MP3. Preserve the 2 MiB limit, remaining rights window, manifest order and exact transport verification.
3. Require unique canonical paths and unique (unit,page,locale,voiceId) tuples. Reject the same audio SHA-256 under different voice IDs anywhere in a course. Unknown fields, missing IDs, language mismatch and mismatched scope or frame fail closed. A lesson can lack recordings. A speaker must never be inferred from filename order, installed speech engines or language alone.
4. Keep the [catalog and range contract](practice-download.md). No additional catalog fields. C needs version-aware strict decoding before serving EMA4. Keep production refusal of synthetic IDs. Require independently verified rights, original speaker/model provenance, human pronunciation review, and source/output digest approval for every variant. A signed identifier cannot prove who spoke.

| Locale | Exact voiceId | Learner label |
|---|---|---|
| en | bella | Bella |
| en | adam | Adam |
| ps | omnivoice-peshawari | OmniVoice Peshawari |

Urdu narration has no admitted ID. Written text retains its true language and direction on fallback. The public local reader has no device speech control. It never substitutes a recording when the selected language or preferred speaker is missing. Existing EMA2 and EMA3 audio stays unnamed. School narration and credit behavior are unchanged. The learner explicitly chooses an available recording and starts playback. Preference is encrypted per profile and language. Switching voice, unit or language unloads the old player. Another page starting playback stops the prior recording. Cold reopen never starts audio.

## Synthetic interoperability fixture

For isolated C tests, extract mobile/tests/practice-fixture.js, mobile/tests/voice-fixture.js and mobile/tools/frame-media.mjs preserving relative paths under an ES module workspace. Use two different disposable MP3 files reading “Look at the seeds.” Call signer() from practice-fixture.js and voiceFixture(key, [firstBuffer, secondBuffer]) from voice-fixture.js. The result exposes bytes, pack and digest. Use key.pin, the full-file SHA-256 and length of bytes, digest as manifestSha256, and the earliest signed expiry. Course g2-science revision 5 has unit seeds, page read, English qa-one and qa-two, with no recording for leaves. C may use an isolated test-only policy for these IDs. Never encode test speech as an original speaker.

Only the explicit Vite mode voice-qa accepts qa-one and qa-two, both English. It rejects the production IDs. Standard mode rejects synthetic IDs. No manifest or environment variable supplied by the catalog can change this build-time choice. QA used one original synthetic English clip and a slowed derivative (9,984 and 13,248 bytes). These are two distinct test tracks from one source, with no claim about original speaker quality or identity.

## Verification

Run in mobile with pinned dependencies and synthetic files one.mp3 and two.mp3 under ignored output/local/media4. The QA runner generates an ephemeral signer and independently allowlists even the malformed fixture manifests to exercise rejection beyond digest filtering.

```sh
node_modules/.bin/oxlint src tests integration tools/{frame-media,test-voices}.mjs
npm test
node tools/test-voices.mjs ../output/local/media4
EMA_QA_PREVIEW=../output/local/media3/fit node tools/test-local-practice.mjs
EMA_QA_WAV=../output/local/media/spoken.wav node tools/test-local-practice.mjs
npm run build
git diff --check
```

36/36 Node tests passed including production metadata, language exclusions and rejection of a QA-signed track in standard mode. Chrome EMA4 passed 1/1 in 8.7 seconds including 11 bad files, distinct track durations, choice changes, player unload on unit and language changes, English fallback without narration, Urdu silence, cold offline preference and playback to completion. Chrome EMA3 passed 3/3 in 17.1 seconds and EMA2 passed 3/3 in 16.7 seconds. TypeScript, standard Vite build, lint and diff checks passed. Standard bundle inspection found the three production labels and no synthetic labels. No native device, named voice playback, network distribution of EMA4 or curriculum clearance was tested.
