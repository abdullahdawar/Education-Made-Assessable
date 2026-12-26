# EMA3 private practice previews

This extends [EMA2](practice-media.md) for local profiles only. Build from the dedicated practice public key and reviewed manifest digest list. No new endpoint, enrollment, entitlement, official credit, narration timing or release approval. The physical RC04 shell stays unchanged.

## Stream A handoff

Use the source review at cf7178df6ebf2dc5a7b20eccb8ce4aeec9bf8972. The 5,304 referenced PDFs and 1,764 MP3s are an inventory. None were opened for this checkpoint. Start with one separately cleared Grade 2 Science unit. Review the original, final derivatives, speaker and language rights, mapping, excluded content, dates and final digest list independently before signing. Do not project held lessons into an eligible unit or assume the preview is safe because it contains pixels. Every signed asset requires clearance equal to public-practice.

- Use the existing compact UTF-8 manifest schema 1 with scope public-practice-media-v3, empty forms, ordered units and course.json first. Use the same Ed25519 envelope as EMA2. Prefix EMA3 plus uint32 big-endian envelope byte length, envelope, then contiguous media in file order. See mobile/tests/preview-fixture.js for exact construction with a synthetic signer and mobile/tools/frame-media.mjs for framing. Never ship the synthetic key or fixture.
- Use one complete revision per course. Split oversized catalogues by course. No partial course patching. Limit the envelope including prefix to 6 MiB, encoded manifest to 262144 characters, course JSON to 4 MiB, each asset to 2 MiB, at most 192 assets, combined raw files to 64 MiB and transport to 66 MiB. The reader slices one asset at a time and authenticates ciphertext per record. Allow space for old and staged revisions and the input package. Activation, rollback floor and expiry follow EMA2. Older readers reject EMA3. School and EMA2 limits remain unchanged.
- Unit notes use binding unit, page empty string, unit ID, locale, one-based number, count 1–5, original equal to SHA-256 of exact original PDF bytes. All pages of a unit/locale share count and original. Include exactly one complete document per unit/locale. Compute source as SHA-256 of UTF-8 JSON.stringify(unit.pages.map(p => [p.id,p.hashes[locale]])) with every body present and individually verified. Use notes/{unit}/{locale}/{number}.grayz, MIME application/vnd.ema.gray-gzip. Each sha256 and bytes covers that compressed derivative. Hashes are lowercase hex. Unit notes follow the selected locale. Missing localized notes stay hidden.
- In an isolated offline macOS workspace run swift tools/preview-pages.swift <reviewed.pdf> <empty-directory> from mobile. Use reviewed inputs up to 2 MiB. Gzip each numbered 1024 × 1448 gray8 output separately. Keep original and derivative digests in review evidence. The app receives only compressed pixels. It requires an exact decompressed size of 1,482,752 bytes and paints one canvas page at a time. No PDF parser, links, external fetch, scripting or PDF navigation on this path. Previews are grayscale with no selectable text or accessible document transcript. Check legibility, cropping and color-dependent meaning before approval.
- Narration uses binding lesson, exact page and unit IDs, locale and source equal to the verified locale body SHA-256. One recording per lesson/locale. Use speech/{unit}/{page}/{locale}.mp3, MIME audio/mpeg. The asset digest and length cover the supplied recording unchanged. Require tag-free, contiguous mono MPEG-2 Layer III frames at 24 kHz, 3–25000 frames. Metadata-bearing or other formats require separate review. If stripping tags, retain original and resulting hashes in the review ledger and approve the final bytes separately. Structural validation cannot certify pronunciation or guarantee decoding. Playback uses the browser or WKWebView audio decoder. The actual lesson body language controls availability.

## Stream C and acceptance

Deliver immutable reviewed packages as private HTTPS attachments with length, digest and ranges. The local reader currently imports files only. Check physical iPhone Files picker, storage pressure, absence of connectivity on cold start and final approved assets before Android acceptance. The next release decision also needs actual device support for DecompressionStream, readable localized previews and recorded audio review. No automatic download or catalog is implied.

## Private synthetic evidence

In mobile with pinned npm dependencies, use a fresh ignored folder under output/local. The test uses a disposable spoken English recording of “Look at the seeds.” encoded as tag-free mono MP3 at 24 kHz and 64 kbps with a QA-only local lameenc 1.9.0 installation. No encoder is shipped. The PDF fixture uses English and Arabic-script Unicode text. No linguistic or voice approval follows from these tests.

```sh
swift tools/preview-pages.swift --synthetic "$M"
swift tools/preview-pages.swift "$M/original.pdf" "$M/fit"
npm test
node_modules/.bin/oxlint src tests integration tools/{frame-media,test-local-practice}.mjs
EMA_QA_WAV="$M/../media/spoken.wav" node tools/test-local-practice.mjs
EMA_QA_PREVIEW="$M/fit" node tools/test-local-practice.mjs
git diff --check
```

Here M was output/local/media3. For the second render create fit first and copy the synthetic original.pdf and spoken.mp3 into fit before testing. The first render exposed unnecessary margins. The corrected converter scales to fit and clips to the visible crop. Final signed fixture was 33,267 bytes, including two gzip pages of 10,183 and 9,359 bytes and a 9,984-byte MP3. SHA-256 evidence follows.

| Synthetic file | SHA-256 |
|---|---|
| Original PDF | 5fb19e97d36c777e6fc04cd3cfe06691a370059f0edf4893c612cf34a7c7fe5c |
| Page 1 gzip | 8579eae5919994c6383d212ba5cde95f7bf1981891f0bec8e52119117ec7c31c |
| Page 2 gzip | 3315dedbd6617b0f1348ed47580b770c9ac56610d4924a70eea58317353e4bac |
| MP3 | fc8a5c109824434a2935421709cf76aada3b000ec6271f44b638237539d62848 |

33/33 Node tests passed, including wrong mapping, missing or mixed pages, tamper, expiry, held content, expansion bounds, MP3 framing, rollback and school rejection. Five random pages with structural audio over the legacy 8 MiB ceiling staged in six chunks of at most 2 MiB. This is not a 64 MiB device benchmark. Lint and diff passed. EMA2 browser regression passed 3/3 in 54.8 s.

Final EMA3 TypeScript and production build passed. Chrome passed 3/3 in 24.8 s, including offline profile reopen, distinct canvas pages, previous/next controls, MP3 playback through end, language change, removal and rollback rejection.

The same built assets ran on an isolated iPhone 16 iOS 26.5 simulator under org.ema.qa.syntheticfit. The separate QA wrapper blocked WebView connections via connect-src 'none', blocked frames and limited media to blob URLs. It supplied a synthetic File on first import and scrolled to the canvas. After simctl terminate and launch the driver unlocked the profile, opened the stored preview, advanced to the second page and played the stored MP3 without importing again. Both runs showed distinct Unicode pages and ended events at 1.25 s. The recording belongs to Garden seeds independently of the displayed unit notes page. The driver scrolls the preview to the screen edge and overlays a test status. This is functional evidence only. No OS network switch, physical picker, listening quality, Android or authorized curriculum acceptance was tested.

Ignored output/local/media3 includes fit/native.log, fit/browser.log, unit.log, legacy.log and screenshots fit-imported.png (SHA-256 65fe7f4ef4f83fe411d1ef4faf877dbb676fcb00aff91a774410b94f6a242011) and fit-cold.png (SHA-256 19cea4b828aad44ecf514ad2c0ebe7f6b2d9ddf645f607650569b6e0f793aa56).
