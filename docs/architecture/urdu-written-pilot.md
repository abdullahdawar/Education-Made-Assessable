# Private written Urdu pilot · 29 December

One Grade 4 Mathematics unit, numbers-above-and-below-zero. Source commit 5ec77880264ddc24faffa09b9e00b838dd581d86. Private-review manifest SHA-256 4b200b94fd0940876ec73f5789dd8edf22ad7ad9b26e1eecebfcb52e01d7d533. Owner-authorized local simulator QA only. Educator, language and rights review remain open.

The packer checked all 17 original references against the unified source, the written file, five objectives, three ordered lessons, seven original rounds with choice IDs and seven worksheet mappings. It verified each PDF digest and page count before rasterizing with pdftoppm at 1500 pixels maximum. Six note pages and seven single-page worksheets totaled 232,441 PDF bytes and 735,216 PNG bytes. Signed body 992,223 bytes. Detached test envelope with base64url body 1,323,202 bytes. No active PDF or translated scoring data enters the reader.

## Reproduction boundary

Use an isolated mobile copy outside Git with locked dependencies, Node 24, Poppler, Xcode and a fresh disposable simulator. No private build inputs in the shipping project.

1. Bootstrap the isolated Capacitor iOS app in founder-urdu mode with authorizeDevice(true) from founderDevice.ts. Capture only its returned commitment. Use normal simulator signing for Keychain support. An unsigned build failed with -34018. Do not target an existing install.
2. Run `node tools/urdu-pilot.mjs "$A" "$SIM_COMMITMENT" > signed.json` with A set to the source worktree. The process generates an ephemeral Ed25519 key in memory for this one-hour scope. Run `node --experimental-strip-types tools/check-urdu.mjs signed.json`. The isolated build trusts the local packer output, never a key supplied at runtime.
3. Put only the raw field in tools/incoming.json as an object. Put the other fields in tools/policy.json with originals set independently from manifest.files in notes, homework-1 through homework-7 order using each sha256. Point the disposable index module at /tools/urdu-sim.tsx. Build with `node_modules/.bin/vite build --mode founder-urdu`, copy into the simulator app and launch. CSP denies network connections. This test-only entry uses the actual Reader and encrypted practice vault with a disposable profile. It bypasses the ordinary dashboard and is separate from the existing 33-course founder index.
4. Select en, ps and ur. Save lesson three. Terminate the app, replace incoming.json with {}, rebuild the web payload and launch over the same simulator bundle. Check the saved step-across-zero ID and switch languages again. Open notes, advance through all six pages and open worksheets one through seven. Retire the simulator and remove disposable signed input and its compiled copy.

## Evidence and limits

iPhone 17 simulator, iOS 26.5. The local test driver checked language and direction on each switch, absence of audio elements, LTR math isolation inside RTL text, saved lesson ID after cold relaunch and decoding of all 13 pages against document IDs. Visually inspected lesson text with negative numbers, the first note with its number line and the first worksheet. Private screenshots in output/local/urpilot29 (imported.png, notes.png, worksheet.png). Simulator and signed input retired. Automatic approval review rejected a combined cleanup command containing rm -f. Cleanup used the verified simulator identity and exact disposable file paths after checking the embedded payload.

The signed test passed with 12 negative checks including scope, target, expiry, signature, language, course, unit, audio injection, altered text and wrong media. From mobile, npm test passed 58/58, npm run build and node_modules/.bin/oxlint src tools/*urdu* passed. Ordinary web output contained no pilot scope. No physical device, reboot, public admission, actual original recording playback or full library upgrade tested. The audio path was unchanged. No Urdu speech download, generated fallback or official credit.

## Next boundary

Before scaling, bind an optional written locale to a separately pinned founder index revision per eligible unit, including source, original and derivative hashes, lesson order, worksheet number and exact page counts. Stage encrypted media one page at a time and activate only after complete verification. The pilot embeds one small body in the encrypted test profile and must not be scaled by concatenation. Measure each unit and split at unit boundaries when necessary. Test an existing bilingual course upgrade with original named recordings, preservation of bookmarks and rollback on failure. Keep the 1,680 new drafts separate from the 368 existing Urdu PDFs, deduplicate by binding and hash, and exclude all 496 held Islamiyat PDFs and H1 material. Require explicit review per unit before any wider admission.
