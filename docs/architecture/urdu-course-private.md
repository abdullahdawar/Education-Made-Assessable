# Grade 4 Mathematics · private written revision

29 December simulator checkpoint. A source 5ec77880264ddc24faffa09b9e00b838dd581d86. Owner-authorized local review only. Language, educator and rights approvals remain open. No phone action.

## Contract

An isolated founder-batch build with VITE_FOUNDER_WRITTEN=g4-mathematics-v2 accepts an independently pinned signed version 2 index with exactly two revisions of this one course. Ordinary builds and the existing 33-entry version 1 index cannot opt in via a file. The version 2 build is not a replacement for the installed 33-course app. Both book hashes and the ordered digest of the ten private-review source manifests are fixed in batch.ts. The packer separately pins the original template and full ordered projection including every original PDF and derivative hash. Each entry binds the exact manifest, course, lesson hashes, media, voices, omissions and order. The simulator commitment, owner evidence digest, session key and deadline are bound to the index. One in-memory signer for 3,500 seconds of QA. The operational bound implies no publication or license expiry.

Revision 1 uses A's original bilingual course. Revision 2 requires that exact installed base before staging and again at activation. The complete revision reuses the original 272 payloads byte-for-byte and adds Urdu label/body hashes, notes and worksheet records. The original picture and worksheet metadata point at the new book hash. Each asset is checked and encrypted individually. Existing vault activation commits the new pointer last and clears obsolete ciphertext. Budget space for both revisions plus incoming transport. This is a full transfer, not a delta. Original profile and unit bookmark stay in the same vault.

The 384-asset default remains intact. Only this revision admits 403 assets, 21 worksheets per unit and up to seven Urdu note pages. All other locales keep five note pages. Existing 2 MiB file, 64 MiB raw and 66 MiB transport bounds apply. No practice is present in the approved input template. All 70 source rounds were checked by ID, order, choices and digest and remain outside this package. No inferred explanations, changed scoring, submissions, official credit, H1 or religious resources.

## Inventory

80 Urdu PDFs total 2,418,840 bytes. Rendered 61 note and 70 worksheet pages as 1024 × 1448 grayscale gzip. Total 2,861,021 bytes, largest page 49,766 bytes. Revision 1 frame 36,980,124 bytes, manifest 136,635 bytes. Revision 2 frame 39,984,928 bytes, manifest 205,150 bytes, book 120,998 bytes. Original media 36,688,906 bytes. The existing 31 Bella, 31 Adam and 20 OmniVoice recordings remain. No Urdu audio, TTS or replacement voices.

| Unit in source order | Urdu pages | Added bytes | Total assets | Missing Pashto lesson IDs |
|---|---:|---:|---:|---|
| Numbers above and below zero |13|278815|41|None|
| Scale, round and estimate |13|276911|41|None|
| Unknowns, parity and patterns |13|267710|41|None|
| Multiplication and division |13|281625|39|estimate-and-split, share-and-check|
| Factors and divisibility |13|264362|38|factor-pair-rectangles, look-at-the-ones, look-at-the-last-two|
| Fractions and percentages |13|278405|39|equal-shares, per-hundred|
| Time and timetables |13|268558|38|units-and-calendars, three-clock-displays, find-a-departure|
| Shapes, area and measurement |14|323443|44|boundary-and-region|
| Position, movement and reflection |13|301719|41|None|
| Surveys, data and chance |13|319473|41|None|

## Private reproduction and results

From mobile with A pointing at the pinned source worktree and D a protected fresh output folder outside Git, create D/pages/UNIT for each template unit. Use real simulator-only founder Keychain bootstrap under the same isolated simulator bundle. Put its 64-character commitment without newline in D/target and the actual restricted owner mandate in D/authorization. Never use a phone commitment. Use locked dependencies, Node 24 and Poppler.

```sh
# Repeat in exact template order for each UNIT
node tools/urdu-pilot.mjs "$A" course-review "$D/pages/$UNIT"
node --experimental-strip-types tools/urdu-course.mjs "$A" "$D"
( . "$D/env"; node --experimental-strip-types tools/check-urdu-course.mjs "$D" )
# Inside a disposable mobile copy only
( . "$D/env"; node_modules/.bin/vite build --mode founder-batch )
```

Build the isolated simulator app with normal Xcode simulator signing and no changed entitlements. The external test driver supplied local 1 MiB segments to the real file input using DataTransfer, one File at a time. The manual Files picker was not tested. CSP connect-src none. The import run used temporary error tracing in the isolated copy to diagnose the draft worksheet ID mismatch. Final cold run used clean source without tracing or incoming file chunks.

- iPhone 17 simulator, iOS 26.5. Created a disposable profile, imported revision 1, opened Mathematics, advanced three named audio tracks muted, selected unit 2 and returned to the shelf. Flipping the last byte of revision 2 rejected the final page and left the bilingual course and bookmark readable. The valid upgrade then reopened on unit 2. A further cold process launch without sources retained unit 2.
- Actual dashboard and Reader language selection, RTL, LTR math isolation, no Urdu audio controls. Cold playback positions Bella 0.626 s, Adam 0.632 s, OmniVoice 0.627 s. These are playback probes, not listening or native-language approval. All ten units, 31 Urdu lesson headings and all 131 page canvases opened offline. Sample screenshots under protected output/local/urcourse29 include note.png, worksheet.png and rtl.png. Visual review sampled the number line, negative signs and wrapped buttons. No claim of exhaustive proofreading.
- Both signed revisions verified. Four ordinary scope rejections and nine scope, expiry, key ID, missing asset, wrong unit, locale, MIME, original and source negatives passed. Only corrupted payload rollback was exercised through native import. npm test passed 59/59. npm run build, node_modules/.bin/oxlint src tests tools/*urdu* and git diff --check passed. Default JS scan found no private mode token, pinned revision or source digest, founder clearance or private worksheet prefix.
- Simulator, signed frames, injected chunks, local staged derivatives and session input files were retired. The physical app, credentials and library were untouched.

## Scaling gate

Generate a per-course inventory first. Keep the 1,680 new drafts distinct from 368 existing Urdu PDFs and 496 held Islamiyat PDFs. Check language, exact source order, activity eligibility, derivative hashes, available space and actual frame limits per course. Do not propagate this two-entry index to the phone. Design a versioned multi-course migration that retains unaffected installed pins and validates an explicit base-to-target digest pair. For courses beyond normal bounds, stage bounded unit parts under one revision with a final complete-set check and atomic switch. Test interrupted import, storage exhaustion, active practice preservation and failed upgrade recovery on a disposable multi-course profile before any device update.
