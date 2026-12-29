# Whole private library and original Urdu PDFs

This records the legacy 368-file checkpoint. See [the later private iPad verification](written-originals-private.md) for the separate 1,264-file reader.

Stream B simulator QA from 7bf22e1bebba00a3d2d663c5a3629c7f8c850a3d. No physical-device change, external distribution, public admission or educational clearance. All H1, official credit, Islamiyat and specialist exclusions remain. The five courses held for additional written Urdu have only their previously admitted original material.

## What the learner actually receives

The signed 33-course base contains 542,386,382 transport bytes and 6,230 assets. The 1,721 original recordings comprise 649 Bella, 649 Adam and 423 OmniVoice Peshawari tracks. The other assets are 306 illustrations and 4,203 rendered pages from 4,024 PDFs. There are **zero original PDF files inside the base frames**. The 17 signed Urdu updates separately add 1,883 color previews from 1,264 documents. They do not include original PDFs either.

The private iOS build can now retain the exact source bytes of the existing 368 Urdu PDFs independently of their 385 previews. The originals total 9,469,351 bytes. Install the five original Grade 2–6 Urdu courses first. Use Manage courses & storage and Add original Urdu PDFs, then select the matching source PDFs. Open the course in Urdu, select a unit, and choose Open original PDF under the notes or selected worksheet. The ordinary preview remains available. This is a private Files import and in-app viewer. No HTTP download route, plaintext export, share sheet or print route is enabled.

| Existing course | Notes | Worksheets | Source PDFs | Pages |
|---|---:|---:|---:|---:|
| Grade 2 Urdu | 10 | 70 | 80 | 81 |
| Grade 3 Urdu | 10 | 70 | 80 | 87 |
| Grade 4 Urdu | 13 | 91 | 104 | 113 |
| Grade 5 Urdu | 7 | 49 | 56 | 56 |
| Grade 6 Urdu | 6 | 42 | 48 | 48 |

## Guardrails

A fresh simulator commitment, temporary off-client signing keys and a 3500-second session were used. The signed original courses supply exact locale, unit, resource, page count, rights deadline and PDF source digest. The complete 368-entry set must match the independent digest fbd595c544042851653e8dfafc16ebc7363318072a7bea944aa56884258b2880. Only PDF MIME, extension, signature, length up to 96 KiB and exact matching bytes are accepted. The largest current file is 69,855 bytes. Files are processed one at a time. Each verified file commits separately under authenticated encryption with a random IV and the course media key. Authentication binds the course media ID and source digest. A failure stops the batch and retains prior valid files. Removal deletes the corresponding encrypted originals with the course media.

Only a debug founder iOS build with EMA_FOUNDER_PDF and the pinned digest list registers the renderer. The JavaScript control additionally requires founder-batch mode and VITE_FOUNDER_PDF=legacy-ur-v1. The native handler requires the main Capacitor frame, bounded input, a digest in the independently verified list, a non-encrypted document and an exact page count between one and five. Core Graphics draws one page at a time from memory. No arbitrary file path, script execution or external navigation is provided.

## Reproduction and evidence

Use the inventory, rendered subset and expected SHA-256 from [the seventeen-course procedure](seventeen-private.md). D is a new protected directory with a fresh simulator commitment, real authorization evidence and no signing keys on disk. Use the same A and M inputs. From mobile run the following checks.

~~~sh
python3 tools/urdu-inventory.py "$A" >"$D/rows"
cmp "$M/rows" "$D/rows"
"$F/render" "$D/subset" "$D/png" >"$D/subpages"
cmp "$D/subpages" "$D/expected"
node --experimental-strip-types tools/multi-urdu.mjs "$A" "$D" "$M" private-seventeen-v1 all-originals
( . "$D/env"; node --experimental-strip-types tools/check-five.mjs "$D" "$A" )
( . "$D/env"; node --experimental-strip-types tools/check-full-library.mjs "$D" "$A" )
npm test
npm run build
node_modules/.bin/oxlint src tests tools/multi-urdu.mjs tools/check-five.mjs tools/check-full-library.mjs
git diff --check
~~~

Use the isolated simulator workflow only. Compile the debug App scheme in the isolated mobile copy, with a unique founder simulator bundle ID and no account or device changes. Copy the verified digest list only to the root of the disposable simulator App.app before installation. Keep all course files, originals, evidence, QA driver and private environment outside the ordinary app and Git.

~~~sh
xcodebuild -project ios/App/App.xcodeproj -scheme App -destination "id=$(cat sim)" -derivedDataPath DD -configuration Debug PRODUCT_BUNDLE_IDENTIFIER=org.ema.founder.all33qa OTHER_SWIFT_FLAGS='$(inherited) -D EMA_FOUNDER_USB -D EMA_FOUNDER_PDF' -skipPackageUpdates
( . ./env; export VITE_FOUNDER_PDF=legacy-ur-v1; node_modules/.bin/vite build --mode founder-batch )
~~~

Actual simulator testing used a fresh profile and the native Import USB courses button. The simulator app-container inbox held byte-compared original frames, without a physical USB cable. All 33 imported. A disposable driver supplied the PDFs and updates through their file inputs, including a corrupt update and a replay which were rejected. The simulator inbox was checked against the exact 33 frames, emptied and verified empty. The cold build omitted the input files and denied network connections.

Cold result PASS 33 158 8481/1883. All 33 courses matched representative original reader text and 32 first-unit original note previews opened. Grade 1 Urdu has no original note preview in its base. Its original text was checked within the expanded Urdu-only book. All 17 written updates passed their page ledger checks. The reader verified all 400 bound bodies and decoded the first Urdu note preview in each of the 158 units. Grade 2 Science retained the saved unit and 1/7 practice state. Bella, Adam and OmniVoice advanced beyond 0.6 seconds muted. This checks playback, not pronunciation. The encrypted asset database contained 6230 originals, 1883 updated page records and 368 PDF files.

The first automation pass selected a preview before the language change settled. The driver now waits for the selected language. No manual touch or native document-picker interaction was verified. The quota test injected a real IndexedDB QuotaExceededError path in the test store without filling a device disk.

## Original-file acceptance and limits

The full-library session opened an exact Grade 2 Urdu note after a cold restart. Its separate exhaustive traversal reached 264 files and 281 pages across Grades 2–4 before expiry. The expired library correctly locked. An intermediate simulator stalled during setup. A subsequent fresh simulator used a different Keychain commitment, temporary signer and deadline. It installed just the five original Urdu courses, imported all 368 PDFs, verified removal of the inbox copies and reopened without the supplied file data. The second test returned PASS original 368 385 799/0 across 46 units. It opened the actual notes and seven worksheets per unit and decoded all 385 Core Graphics pages at 1024 × 1448. The 799 records comprise 431 original assets plus 368 encrypted PDFs. The test did not depend on the previous profile or unexpired credentials from another device.

For the grade 4 Mathematics number-line example, the original six-page note SHA-256 is 76d367feb42d92e2e9c295c362da798adc1a3c3cf66105f92cc4d439710e9110. The one-page first worksheet is a76506e460156664b678691d233970e2bc514899ea2b019f4d64ed693be6cade. Visual reinspection of the pinned color pages confirmed the RTL layout, minus signs and number line from −6 to 6. The [native pilot](urdu-written-pilot.md) exercised the corresponding note and worksheet previews. The 33-course run checked the first Urdu note in every migrated unit. These Mathematics checks cover preview rendering only.

Run python3 tools/check-pdf-inventory.py "$D" "$M" to recheck current source bytes, PDF signatures and exact page bindings against the pinned render ledger. SHA-256 of sorted lines containing source digest, one space and page count, joined by LF without a final newline:

- Existing 368 originals, 385 pages, 4c7cea8b8f749765ceac7c739968bf3d56bf36d9e6af9c1de4096592f2de80db.
- New 1264 sources, 1883 pages, 458244df6ea7c3039e180bf9f2fc0a60e955795135bc3c77e94de6e21d945026.

The existing reader intentionally rejects the new set. It requires all five original Urdu courses, original media bindings and an independent 368-document allowlist. The 17 written updates have different signed resource bindings. Their exact source PDFs total 29,357,217 bytes. There are 42 six-page, four seven-page and two eight-page documents. The 98,817-byte six-page Grade 4 unknowns-parity-and-patterns note exceeds 96 KiB by 513 bytes. The eight-page units are first-programs-and-loops and trace-test-and-repair.

Next use a distinct private version with per-course source digest, exact byte and page counts, unit and worksheet identity, active base and written target pins, device and expiry. Independently pin the native renderer and test the largest files with a separate bounded path, without changing the legacy limits. Tie ciphertext removal to written update replacement and preserve the five held courses and six Islamiyat exclusions. No download, export or publication authorization follows from the file audit.

Final regression passed 64/64, including wrong MIME, extension, altered equal-length file, oversize, expired access, bad key, profile isolation, ciphertext mutation, quota rollback and deletion. Production type check and build, focused lint, diff checks and ordinary JavaScript exclusion scan passed. The private renderer requires both DEBUG and EMA_FOUNDER_PDF in Swift. No App Store archive or physical device was tested. Disposable simulator instances, signed frames and session input copies were retired. No private keys or original documents are committed.
