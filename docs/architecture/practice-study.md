# EMA5 private Grade 2 Science study resources

B baseline 50d9a72fc91274df752024ca696a85e52ad8da74. A a6c93cf1f399e58453411b0b66b4d8c46dd1a3dc reports 10 units, 30 lessons, 89 recordings and 22 note pages. The 70 picture-dependent rounds and 140 homework PDFs are still review-only. This client checkpoint uses synthetic inputs exclusively. It does not clear any resource, repair the missing Pashto recording or change school access, official forms, H1, progression or credit.

## A packer and C admission

Use [EMA4 framing and voice policy](practice-voices.md) with the following version-specific differences. A and C must explicitly implement EMA5. Keep older version validators strict. Reference implementations are mobile/src/study.ts, mobile/tests/study-fixture.js and mobile/tools/frame-media.mjs.

1. Pair magic EMA5 with signed scope public-practice-media-v5. Require g2-science and 1–10 unique units. Keep schema 1, keyId pilot, minimumReader 1, empty forms, course.json first, exact course and revision, Ed25519 verification, independent manifest approval, restricted paths, byte hashes and rights. Keep the 66 MiB transport, 64 MiB raw total, 6 MiB framed header, 4 MiB course and 2 MiB individual media limits. EMA5 only allows up to 384 media files and 393216 encoded manifest characters. Count actual worksheet **pages**, not just documents. With 111 existing assets and 10 pictures the remaining count budget is 263 worksheet pages, subject to actual bytes and header size. Do not truncate a course to fit. More needs a separate negotiated format.
2. Require each unit to contain study with exactly illustration and worksheets. Illustration contains id (lowercase slug), original (lowercase SHA-256 of the original artwork) and alt (nonempty localized text of at most 512 UTF-16 code units per locale). Use en or en plus ps. Include one to seven bounded local reader rounds. Each round adds resourceId equal to the unit illustration id. Match all prompt, tile, hint and explanation locale sets to alt. Use only reviewed public tile configuration and its local comparison sequence. No assessment definitions, grading routes, scripts, answer keys or official unlocks. For explicitly reviewed mappings call tools/g2.py practice(unit, languages, 2, reviewed_picture=exact_id). The default converter still holds picture rounds. Specialized activities remain excluded. Do not guess mapping from filenames or page order.
3. Each worksheet declaration contains exactly id (homework-1 through homework-7), locale (en or ps), original (SHA-256 of the exact PDF), page and count. Use page equal to a matching lesson ID only for an established lesson association, otherwise empty string for an explicitly unit-wide worksheet. Require the corresponding locale body on that lesson or every lesson for a unit-wide item. Use 1–5 pages per document and unique (unit,locale,id). Declare only cleared, passive student study resources. Independently inspect every image and worksheet for hidden or restricted content, answers, rights and legibility.
4. Both new asset types require exactly binding, unit, resourceId, original, source, path, mime, bytes, sha256, clearance and rightsExpiry plus the worksheet-only fields below. Source is the SHA-256 of the **exact course.json bytes**. It binds the complete revision, local round IDs, picture association, alt and worksheet declarations. Original must match the corresponding declaration. Digest and length cover the final compressed derivative. Require clearance public-practice and the existing 180-day admission horizon. Review both originals and derivatives independently. No original SVG or PDF bytes travel through these fields.
5. For binding activity use pictures/{unit}/{resourceId}.rgbz and application/vnd.ema.rgb-gzip. Render reviewed artwork offline in an isolated environment with no external loads. Preserve aspect ratio and fit on an opaque 768 × 432 canvas. Output top-to-bottom row-major RGB8, no alpha, profile or header, gzip exactly 995328 raw bytes. One image serves every round of that unit. Browser and native draw raw pixels only. This supports illustrated tile choices, not arbitrary clickable SVG regions.
6. For binding worksheet add exactly locale, page, number and count. Use worksheets/{unit}/{locale}/{resourceId}/{number}.grayz and application/vnd.ema.gray-gzip. Convert each reviewed PDF via mobile/tools/preview-pages.swift. Gzip each 1024 × 1448 gray8 page independently. Require contiguous 1-based page numbers. The reader selects one worksheet and opens pages on demand. Raster previews have no selectable PDF text, accessible transcript, editing or submission.
7. Every declared resource must exist exactly once. Missing, extra, mismatched or malformed descriptors reject the entire revision before activation. Old data stays active on failure. Existing encrypted staging, rollback floor and atomic activation apply. On reopen, a missing or corrupt picture blocks its activity controls. Missing worksheet data blocks the affected page. Local feedback is transient. This does not award or persist official progress.

## Reproduction

Use a fresh ignored output directory M in mobile. The generator creates a synthetic PDF and never reads classroom sources.

```sh
M="$PWD/../output/local/study5"
mkdir -p "$M"
swift tools/preview-pages.swift --worksheet "$M"
PYTHONPATH=tools python3 -B tests/study_projection.py
npm test
node tools/test-study.mjs "$M"
node tools/test-voices.mjs ../output/local/media4
EMA_QA_PREVIEW=../output/local/media3/fit sh tools/test-download.sh
node_modules/.bin/oxlint src tests integration tools/{test-study,frame-media}.mjs
git diff --check
```

The 3,040,484-byte Chrome fixture reuses one synthetic three-page garden worksheet across seven slots in each of ten units, with ten rendered flower pictures, for 220 media descriptors. Seven example interactions are repeated with each picture. These are capacity and functional checks only. The separate 93,041-byte simulator fixture uses one unit, seven rounds and two worksheet slots.

## Results

- Python held seven synthetic rounds by default, projected all seven with the reviewed ID and rejected three invalid mappings. Node 41/41 passed, including negative resource admission, corruption, stale revision, deletion, expiry and recovery checks. TypeScript, production builds, lint and diff checks passed.
- Chrome EMA5 1/1 passed in 26.1 seconds. The test checked all 70 synthetic tile interactions and the expected sun pixel per unit, changed worksheets, navigated pages, reopened offline, tested retry feedback, deleted the disposable profile's media records, then confirmed that picture-dependent controls were absent and the missing page was reported.
- Chrome EMA4 voice regression passed 1/1 in 13.4 seconds. C's pinned loopback EMA3 transfer passed with cancellation and exact resume. Chrome downloader regression passed 2/2 in 19.0 seconds including unsigned 66 MiB rejection. C does not yet serve EMA5.
- Isolated iOS 26.5 simulator Debug build org.ema.qa.studyfive passed. The QA driver supplied a File to the production input with WebView network connections blocked, selected activity 2 and chose Red. After simctl terminate and launch it unlocked without importing, repeated the activity and opened worksheet 1 page 2. The driver scrolled the page and added test status text. No physical picker, airplane-mode device, native HTTPS delivery or original content acceptance. Local evidence under output/local/study5 includes browser.log, native.log, practice.png (SHA-256 6b9c3d76d40dd8933aa7cdf234fa949394011150cd55a6f24d479a40f61a7726) and worksheet.png (SHA-256 bc75d6e327b394744fb3cfcfb16849278c799bf0630e4fb74b567afa14aa3354).
