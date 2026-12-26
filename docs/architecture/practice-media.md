# Private local practice media checkpoint

This extends [invitation-free practice](invitation-free-practice.md) without changing school APIs. The synthetic Garden lab lesson uses the English sentence “Look at the seeds.” Choose a signed .ema file in My practice. Open PDF or Open recording, then use the media controls. The buttons follow the actual lesson language including fallback. A missing or damaged local file stays closed. Retry or remove the course and import the approved file again. No network recovery or institutional privileges.

## Stream A packer contract

- Keep the original reader checks, empty forms and dedicated approval process. No production signer or release approvals are supplied. Obtain clearance for the final text, file bytes, source association, locale, speaker and rights separately. A clearance field alone cannot authorize anything.
- Use the exact v1 course envelope with a signed manifest of schema 1, minimumReader 1, keyId pilot and **scope public-practice-media-v2**. First file course.json, then 1–12 media descriptors. See the Asset type and lessonPDF encoder in mobile/src/practiceMedia.ts and working synthetic construction in mobile/tests/media-fixture.js. The fixture signer is test only.
- For every descriptor set unit and page to matching IDs using lowercase ASCII letters, digits, underscore or hyphen. Set locale to en, ur or ps with a matching body. Source field `source` is the lowercase SHA-256 of exact UTF-8 body bytes. Set clearance to public-practice. Path must equal `media/{unit}/{page}/{locale}.pdf` or the corresponding .wav path. Use application/pdf or audio/wav respectively. Include bytes, sha256 of exact file bytes and rightsExpiry in Unix seconds. Require at least 180 days remaining at admission. Earliest expiry closes the course. Time uses the local clock.
- Only a deterministic single-page lessonPDF(body) of 1–900 printable ASCII characters fitting 22 lines is admitted. This avoids arbitrary PDF actions and links. WAV must be canonical 44-byte RIFF/WAVE header with mono PCM16 little endian at 8–48 kHz and nonempty samples. No MP3, arbitrary source PDFs, illustrations, timed highlighting or fallback media. Limit each asset to 2 MiB and combined raw course and assets to 8 MiB.
- Sign exact manifest UTF-8 bytes with the dedicated Ed25519 key and independently allowlist that manifest SHA-256 in the build. Envelope is UTF-8 JSON with manifest, signature and course as unpadded base64url. Call frame(envelope, orderedBuffers) in mobile/tools/frame-media.mjs. Output is ASCII EMA2, unsigned big-endian 32-bit JSON byte length, JSON, then contiguous raw media in signed order. Prefix plus JSON at most 6 MiB, encoded manifest at most 90,000 characters, total at most 10 MiB. No extra bytes.

## Storage and delivery

The app stages one media file at a time into IndexedDB using a fresh AES-GCM key per install, random IVs and release-specific record addresses as authenticated data. Only the encrypted profile vault holds the durable key and active pointer. Browser and WKWebView use the same side store. On native the vault uses SQLite and Keychain. Activation happens in one vault commit after validation. Replacements must advance revision. Removal retains the revision and digest floor, allowing exact re-import or a newer revision. Old records are cleaned up after commit. Interruption or storage errors can leave orphan ciphertext. Eviction can require re-import. Deletion does not remove an original file outside the app. On open the app rechecks bytes and association, then uses short-lived blob URLs. No public routes or file URLs.

Stream C can serve the unchanged reviewed .ema over trusted HTTPS as application/octet-stream with Content-Length, attachment filename, immutable content hash and range support. Keep institutional tokens and invites out of this path. No endpoint or downloader implemented here. Import progress counts checked and staged media bytes only. Next steps require a cleared sample, safe support for actual multipage PDFs and compressed recordings, durable native storage and cleanup tests, trusted delivery, physical picker and cold offline iPhone acceptance, then separate Android verification. Source inventory counts do not imply clearance.

## Synthetic verification

From mobile, npm test passed 30/30 including signed negative inputs, mismatched path/type/lesson, bad WAV, missing bytes, corrupted ciphertext, wrong key, expiry, held fields, deletion, re-import and revision floor. TypeScript, lint and diff checks passed.

```sh
node_modules/.bin/tsc --noEmit
node_modules/.bin/oxlint src tests integration tools/{frame-media,test-local-practice}.mjs
npm test
EMA_QA_WAV=../output/local/media/spoken.wav node tools/test-local-practice.mjs
git diff --check
```

Supply a disposable canonical WAV for the synthetic sentence above. QA used local system speech converted to mono PCM16 22050 Hz, 52,892 bytes. The 56,438-byte package and ephemeral QA build must stay private. Production build and Chrome Playwright passed 3/3 in 37.2s, including offline cold profile reopen, PDF blob frame navigation, audio advancement and ended event, language switch, deletion and older revision refusal. No school API calls.

On the isolated iPhone 16 iOS 26.5 simulator the same QA assets plus a test-only DOM driver ran under org.ema.qa.syntheticmedia. Capacitor iOS sync and Debug xcodebuild with resolved Swift packages succeeded. The driver injected the synthetic File through the import input. The PDF sentence rendered and the audio ended event reported 1.20 s. After simctl terminate and launch the driver unlocked without importing again. The PDF rendered and playback ended at 1.20 s again. Local evidence in output/local/media includes native.log, browser.log, final-unit.log, open.png and cold.png. Cold screenshot SHA-256 f47d9264a5842368df5ba4125a0554bd1691608eccb374129f6faff64d411d32. Simulator networking was not disabled. No listening-quality, physical Files picker, airplane-mode phone, Android, clearance or release claim. RC04 on the owner’s phone remains untouched.
