# Exact written Urdu PDFs on a private iPad simulator

The owner reviewed the written PDFs. This implementation covers only the [17 admitted updates](seventeen-private.md) on the private founder index. The other 416 new documents remain out of scope across Grade 1 Mathematics, Grades 2, 3 and 6 Pakistan Studies and Grade 6 Science. Six Islamiyat courses, H1, official assessment material, answer keys, credit and independent specialist gates remain unchanged. There is no Urdu audio.

## File admission

Use the existing independently verified device-bound base index and separate signed written pairs. Run the current source inventory and compare it with the approved rows. Run the following from mobile in the protected session, with the matching founder session environment loaded for the last two checks. Use a fresh output directory for each device. Do not copy a simulator configuration to a physical device.

```sh
python3 tools/urdu-inventory.py "$A" > "$D/checked-rows"
cmp "$D/rows" "$D/checked-rows"
python3 tools/check-pdf-inventory.py "$D" "$M"
node --experimental-strip-types tools/check-five.mjs "$D" "$A"
node --experimental-strip-types tools/check-full-library.mjs "$D" written-originals-v1
```

The last check binds every source file to its exact course, unit manifest, notes or homework-1 through homework-7 slot, digest and page count. It writes written-pins, 92,194 ASCII bytes, SHA-256 9c8b3081bcef23b445f2fcc654678e5fa2cef0224a6d4adcf6f869f7aec192a1. Each row contains the lowercase source SHA-256, decimal length and decimal page count separated by single spaces, sorted by digest and joined with LF without a trailing LF. Both client and native renderer independently require that digest.

Use founder-batch mode with the existing private-seventeen-v1 policy, VITE_FOUNDER_WRITTEN_PDF=written-originals-v1 and VITE_FOUNDER_WRITTEN_LENGTHS set to the emitted written-lengths. Include written-pins in the isolated org.ema.founder. app bundle. The Swift handler needs DEBUG, EMA_FOUNDER_PDF and EMA_WRITTEN_PDF_V1. The [legacy 368 PDFs](full-private-library.md) retain their separate pdf-pins, switch and maximum of 98,304 bytes and five pages. No source PDFs belong in the app bundle.

After installing the bases and all 17 updates, open Manage courses & storage and choose Add originals for the 17 written Urdu updates. Select the exact PDF files in batches. The app checks the live profile and session, reconstructs the pinned inventory from the active written revisions, and processes one file at a time. A filename alone never assigns a worksheet. A failed or cancelled batch retains committed files. Reselecting matching inputs is safe. Each AES-GCM record uses the profile's random written target key and binds its address, course, base, device, deadline, revision, unit, document slot, byte length and page count. Removing or replacing a base retires that target's encrypted originals and previews together. An interrupted cleanup is journaled for the next unlock. An already installed written update cannot be overwritten by replay.

In Urdu, choose a document and Open original PDF. The separate preview control continues to use the signed color derivative. Exact reading decrypts and hashes the original, then renders a single requested page in Core Graphics after native verification of source digest, byte length, actual page count and page range. The handler only accepts the local Capacitor main frame. No navigation to PDF links, temporary plaintext export, system share sheet or generic file viewer is enabled.

## December 29 verification

Started from 08f02c11e07ce47913250a9bf7a40bdd94a8e329 on integration/ema-v3. Used an isolated iPad Air 11-inch M4 simulator on iOS 26.5, a fresh simulator Keychain commitment, temporary off-client signing keys and a 3,500-second private window. No physical target, release identity or real learner. The QA driver was separate from shipping source.

- Regenerated the source inventory byte-for-byte and independently regenerated all 1,883 color derivatives against the pinned page ledger. The originals have a separate input path. The base transport measured 542,386,382 bytes, the 17 written frames 87,102,186 bytes, the legacy PDF inputs 9,469,351 bytes and the new PDF inputs 29,357,217 bytes. The simulator data container occupied approximately 673 MiB after import and inbox cleanup. Allow extra space for staging, app storage overhead and updates.
- Imported all 33 base courses, the 368 legacy originals, all 17 written revisions and the 1,264 new originals. The scripted controls rejected a changed update, replay and corrupt PDF batch. Cancellation stopped before the first write. Retry completed. There were 9,745 IndexedDB records comprising 6,230 base media, 368 legacy originals, 1,883 written previews and 1,264 written originals.
- Compared each incoming course with its authorized frame before removing the staged copies. Terminated the app and relaunched the same simulator bundle without the supplied files. The driver used the real local profile and reader, with expected text hashes only for comparison. It verified the Grade 2 Science unit bookmark and 1/7 practice status, opened a legacy Grade 2 Urdu original and observed playback advance beyond 0.6 seconds for Bella, Adam and OmniVoice Peshawari on the original recordings. This was muted playback telemetry. No new recording was supplied.
- Grade 4 Mathematics numbers-above-and-below-zero opened the six-page original note and first worksheet. Portrait screenshots showed RTL text, the negative labels on the −6 to 6 number line and the worksheet response area. Zoom to 200% and return to fit width worked. At fit width the source has large margins. Zoom centers the current viewport and can require scrolling back to the heading. The 98,817-byte six-page unknowns-parity-and-patterns note and both eight-page Grade 4 Computer Science notes also opened.
- Ran npm test (65/65), npm run build (type check and Vite), node_modules/.bin/oxlint src tests tools/check-full-library.mjs tools/multi-urdu.mjs tools/check-five.mjs and git diff --check. Simulated quota failure, abort before commit, interrupted post-commit cleanup, cross-profile isolation, corrupt ciphertext, expiry, wrong course, target, device, base, document, count, MIME, extension, oversized input, duplicate and unrelated input in deterministic tests. The cleanup test exercised the same target removal operation used by the unlock journal. It did not exhaust physical storage.
- Compiled the ordinary unsigned Release simulator variant without founder flags. Checked the executable and JavaScript for the private message names, written pin, cohort and storage markers, and checked that both pin files were absent. No App Store archive was created.

## Cold traversal result

The scripted reader opened 158 notes and 1,106 worksheets across all 158 units. The final verification matched all 1,264 independent document bindings and counted 1,883 decoded original pages at 1024 × 1448. It checked the 400 written lesson bodies by digest. Eight Grade 1 Science science-01 records had an unspecified page count (zero). The independently regenerated ledger, signed image counts and native PDF counts agreed on four note pages and seven one-page worksheets. The original source metadata was left unchanged.

The separate landscape harness built and launched but the last captured dashboard remained portrait. The simulator was shut down when work resumed. Landscape remains unverified. The disposable simulator, temporary input copies, signed frames, injected drivers and session environment were retired. No physical device was touched.

## Physical handoff

The project declares iPad support, portrait and landscape orientations and a deployment target of iOS 15. This does not establish minimum-version runtime compatibility. Check the actual iPad OS, supported crypto and native plugins, available space, pairing, Developer Mode and provisioning on connection. Use a distinct isolated bundle on the authorized team. Bootstrap its own commitment, prepare a fresh private session, independently verify every frame and pin, then install the matching build without replacing any other app. Keep source files in controlled local staging. The owner creates a profile privately. Verify 33 bases, 17 written updates and both exact-file batches, progress, original voices, zoom, cold airplane-mode reopen and removal of only the verified staging copies.

The simulator used a scripted file input and a simulated app inbox. Manual Files selection, wired iPad transfer, physical storage pressure, radio isolation and touch remain device checks. The reader uses local storage and no remote document service. Neither a PDF download service nor export to Files is implemented. A future authenticated transfer needs a separately authorized delivery route, exact manifest pins, bounded resumable staging and final verification before encrypted import. Export would need a separate access and retention decision for copies outside the encrypted profile.

### December 29 Android isolation follow-up

The legacy original-file deletion branch now uses the existing build-time founder switch. The shared media deletion still runs in ordinary builds. A regression test first confirms that ordinary cleanup leaves the private ciphertext untouched, then compiles the same module in founder-batch mode and confirms removal. No change to the staged payload checker. From a clean isolated mobile copy with the locked dependencies, npm run build, node_modules/.bin/cap sync android and node tools/check-android-payload.mjs passed with 9 files, 393,007 bytes and SHA-256 3908beee3487b617144c9adad76877e74f1b14096f24775cda6057d67ddc4974. This checks staging only. Inspect the final APK or AAB separately. All 65 tests passed.

### Fresh iPad installation sequence

1. Budget at least 2 GiB free as a planning allowance, not a measured minimum. The four input sets total 668,315,136 bytes and the populated simulator container used about 673 MiB. Allow more for the app and temporary copies.
2. Once the owner connects the unlocked tablet, use xcrun devicectl list devices to identify that iPad only. Check its OS, free storage, pairing, Developer Mode and team provisioning. Confirm the new isolated bundle ID is unused. Follow [the USB procedure](founder-usb.md) for that target only.
3. Install the commitment bootstrap only when coordinated. Independently capture the displayed commitment. Generate fresh device-specific private frames and verify the index, pairs and both PDF pin sets before signing the final build under the same bundle ID and team. Exclude simulator automation. Never reuse a phone or simulator session.
4. Import the 33 course frames through the controlled inbox. Use Files for the 17 signed updates and both separate PDF inputs. Check the on-device counts and sample notes, worksheets, zoom and playback in both orientations. Verify the encrypted profile reopens with Wi-Fi and cellular off before controlled staging cleanup. Do not uninstall or erase any existing profile.

### December 29 tablet viewport follow-up

From c530314bd9a93d9b84a5ee709e42f782f000c111, a disposable iPad Air 11-inch M4 iOS 26.5 simulator ran one ephemeral signed synthetic Grade 2 Science package. The isolated harness enabled the dashboard presentation for this legacy fixture, mounted the existing ZoomPage component on its synthetic preview canvas and requested landscape geometry through UIKit with a test-only full-screen preference. No shipping source, signing policy or admission rule changed.

The live native WebView changed from 820 × 1180 to 1180 × 820. Screenshots show a landscape app window on an upright simulator display. Full-screen display rotation, multitasking variations and physical touch remain unverified. In both shapes the dashboard opened Science, the reader scrolled to the PDF preview, zoom reached 150%, Fit width worked and Library returned to the shelf. Document width matched viewport width throughout. Reader scroll offsets were 449 and 628 CSS pixels, with the header at y=0 and controls visibly clear of the status area. A separate Chromium viewport run passed both sizes. No tablet defect was established.

Local evidence in output/local/pad30.VCirqy includes proof, browser.log, portrait.png, landscape.png, landscapereader.png and landscapezoom.png. Landscape reader screenshot SHA-256 e2ba4898aba3c101dff14f48dd903c5a5c4dc62c2ba44541dabe8b2757a447c9. The simulator was retired. Do not install the harness. Follow the fresh iPad sequence above and check full-screen rotation with the actual device. Deployment target 15.0 and device families 1,2 were reconfirmed from the Xcode project.
