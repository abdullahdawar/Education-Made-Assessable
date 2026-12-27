# Founder batch v1 · private Files only

B checked Stream A 81234a87521054df6b1eae1449a9dc76a07be87f against the 33 sorted review-required IDs from mobile/src/courseRegistry.json. No real signatures, authorizations issued, physical install or file transfer here. All six Islamiyat IDs, official assessment forms, H1 unlocks and school services remain excluded. Owner attestation is separate from independent public review. Existing founder-ios remains the single-course build.

## Contract for A and independent B verification

Use Node 24 from B mobile, private local storage, mode 0700, no cloud sync. Read A's ema-batch folder as D with its sibling ema5-g2-science. Set session fields only after confirming the designated physical target, owner authorization and actual rights dates. See founder-files.md for device bootstrap, identical isolated app ID, Keychain, deletion and clock limitations. Keep school and public practice settings empty. A simulator commitment is unusable for the phone.

1. Use a fresh off-client Ed25519 signer for this session only. Session is {device,until,pin,attestation,rightsExpiry}. Device is the independently captured bootstrap commitment. Pin is base64url raw public key. Attestation is lowercase SHA-256 of the exact privately retained owner evidence bytes for the authorized scope. Check the evidence and scope independently. A hash by itself proves no permission. Both times are integer Unix seconds. Until may be at most seven days ahead. Private file rightsExpiry must cover until. Use the same deadline when only that test is authorized. If actual evidence cannot support these terms, stop before packaging.
2. Use tools/batch-plan.mjs as the deterministic reference. In candidates order, parse fresh reading.json for each course except g2-science, where the input is the unchanged sibling draft.json book with its fixed SHA-256. Load the pinned review and call project(book,plan,review) once as specified in founder-practice.md, then describe(book,plan,sha256(rawPlanBytes),session). Preserve JSON property order, compact UTF-8, source IDs, all positions and exact body hashes. Do not reserialize the plan before hashing it. The output body and raw are the exact course and manifest bytes. The entry commits to both, the source tuples, full ordered asset metadata, voice subset, gap tuples and retained plan. Check original/derivative evidence against A's retained audit. Re-read each derivative in plan.media order from its course directory and verify length and SHA-256.
3. Serialize {version:1,device,until,pin,attestation,entries} in that exact order with JSON.stringify. B must independently run await recompute(D,session) from tools/batch-plan.mjs on the separately verified source snapshot. Compare raw bytes and digest with A before signing. Never accept an index digest taken from the transfer alone. No provisional rows. Exactly 33 sorted entries are required. The index fixes the available set. The owner may import individual whole courses in any order.
4. Only in a separately authorized signing step, sign the exact index and each manifest independently with the same session key, then retire that private key. Use frameFounder({manifest,signature,course},files) from tools/frame-media.mjs per course with unpadded base64url values for raw, signature and body, respectively. Keep files in exact order. No concatenation of courses. Frame is EMA5 with distinct keyId founder-batch-v1, scope founder-batch-v1/device/until/attestation and founder-device clearance. Keep single-course and public credentials separate. Verify final transfer bytes privately. The signed plaintext Files copy needs controlled local storage and deletion.
5. Build with node_modules/.bin/vite build --mode founder-batch --outDir "$PRIVATE_OUTPUT". VITE_FOUNDER_DEVICE, VITE_FOUNDER_UNTIL, VITE_FOUNDER_PIN and VITE_FOUNDER_ATTESTATION come from the verified session. VITE_FOUNDER_INDEX is B's exact compact string, VITE_FOUNDER_DIGEST its independent lowercase SHA-256, VITE_FOUNDER_SIGNATURE the detached base64url index signature. Never embed a private key, attestation text, fixture or driver. No signing API, server catalog or school session. C 7a6988f requires pilot/public scope by inspection. No C changes or runtime test.
6. The client rechecks Keychain, expiry, index and per-file signature, verifies order, associations and digest pins, and stages a single encrypted course before swapping the vault pointer. Failed or interrupted imports retain the previous pointer. Normal rollback checks apply. A different session key requires fresh import. No mixed-session access or multipart fallback. The existing 384 asset, 64 MiB raw, 66 MiB frame, 6 MiB header, 393216 manifest character and 2 MiB per-media limits remain. The batch reader accepts up to 13 units. Grade 2 Science still requires the exact 10-unit book and sole known missing Pashto recording.

## Historical reading-only measurements before founder-practice.md

Read-only sizing command from mobile with D set to the A batch directory

    node tools/batch-plan.mjs "$D"

The CLI uses width-only dummy values and discards all materialized bytes. Two runs matched. It recomputed unsigned manifests and checked 6,230 derivative files including 536,290,250 media bytes, their hashes, bindings, MP3 frames and decompressed raster sizes. It did not independently audit upstream rights or play each recording. Total projected transfer 542,386,382 bytes before encrypted storage overhead. No split required. Maximum 374 assets, 37,644,488 raw bytes, 37,900,720 framed bytes, 333,577 header bytes and 230,314 manifest characters. Recheck final inputs before signing. Device storage, restart time and full library performance remain unmeasured.

317 unit positions, 306 complete, 782/801 lessons. Grade 1 Urdu keeps the 19 held text positions visible by unit and source ordinal. Empty labels use existing IDs. No substitute lessons. 649 Adam, 649 Bella, 423 OmniVoice, 306 pictures, 682 notes pages, 3,521 homework pages. Named gaps are 11 Adam, 11 Bella and 64 OmniVoice including Animal Features / investigate. No Urdu recordings or generic narration. Only the prior 70 Grade 2 Science practice rounds are admitted. No explicit plain-round payload was supplied by the batch reading projection. Of 1,914 held rounds, 1,886 lack image binding, 1,474 also lack explanation, three have shape issues and 28 have only course-policy holds. These categories overlap. Retain holds pending authored safe configuration and association checks.

## Tests

From mobile, npm test passed 47/47. npm run build, node_modules/.bin/oxlint src tests tools/frame-media.mjs tools/batch-plan.mjs and git diff --check passed. Production assets contained no batch scope, QA pin, index digest or signature even with the synthetic variables set. Tests cover altered signatures, pins, order, exclusions, missing/extra entries, duplicate manifests, oversized counts, revision and digest mismatches, and standard importer rejection.

Xcode Debug iOS 26.5 simulator only. Built the bootstrap from the current source in an isolated Capacitor project, then installed same-ID simulator resource replacements with ad hoc simulator signing. Bootstrap and rejection text cleared the status area. Synthetic signed index with two usable fixtures and 31 metadata-only test rows. Driver submitted File objects through the practice input, opened Grade 1 mathematics with 13 units, selected unit 13, switched to Grade 6 Urdu, checked RTL and illustrated rendering, and repeated after process termination and removal of both sources with connect-src none. Expired configuration denied entry. Manual picker, real recordings, real 33-package import, physical iOS and Android remain untested. Local evidence in output/local/batchB includes final.log, final-unit.log, final-prod.log, bootstrap.png, first-look.png, expiry-final.png and final-reopen.png.

Unsigned measurements in order of course, unit positions, media count, manifest characters, header bytes including prefix, projected frame bytes and raw bytes

    g1-english 12 180 110171 154550 13130831 13009463
    g1-mathematics 13 374 230314 333577 37900720 37644488
    g1-pakistan-studies 8 184 118630 169957 14993268 14861704
    g1-science 8 205 127042 177208 12931846 12792160
    g1-urdu 12 1 1876 7067 13337 10061
    g2-english 12 156 97707 136965 17373354 17265730
    g2-mathematics 13 356 224182 329129 34228546 33978025
    g2-pakistan-studies 8 183 121259 181417 19566490 19430089
    g2-science 10 261 167756 310731 23216802 23013200
    g2-urdu 10 91 62323 107294 1984559 1910891
    g3-english 12 188 119562 173924 26871779 26738524
    g3-mathematics 12 319 210106 302101 27311527 27078320
    g3-pakistan-studies 8 189 129198 190550 19177539 19032901
    g3-science 12 276 181171 261167 22796432 22595160
    g3-urdu 10 97 68046 124469 2413244 2330990
    g4-computer-science 4 108 72492 106616 10049560 9968435
    g4-english 9 144 95443 155086 34822397 34711941
    g4-mathematics 10 272 182180 291218 36980124 36770582
    g4-pakistan-studies 11 308 203882 304845 30487600 30258375
    g4-science 10 276 186780 279710 30630567 30420452
    g4-urdu 13 126 89003 165495 3184124 3075896
    g5-computer-science 5 115 76636 105172 6607263 6523391
    g5-english 8 106 69563 93426 7474798 7399167
    g5-mathematics 11 256 169687 235607 16964713 16778444
    g5-pakistan-studies 9 207 141438 197004 14173293 14017861
    g5-science 10 233 155384 222226 18606214 18434017
    g5-urdu 7 63 44487 68651 1129490 1078860
    g6-computer-science 5 115 77052 103966 5752349 5668466
    g6-english 8 120 77079 104325 8809981 8725988
    g6-mathematics 8 184 127091 175189 12606168 12466950
    g6-pakistan-studies 11 231 157514 222798 12829837 12655900
    g6-science 12 252 170532 246999 16486103 16296352
    g6-urdu 6 54 38003 57693 881527 838499
