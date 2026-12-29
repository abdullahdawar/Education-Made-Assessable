# Grade 1 written updates and native recovery

Private simulator QA only. B baseline f54b42af8d3ec909000a3e49907b4057b3e51117. A projection d5f5cf023f3174f4f92840db63f7683db9b43df1, SHA-256 bc1d387340486439c6584c510c250639732eb315cf9af6acc70efdc9f7114fac. The live A checkout was 871a4a244782ac8d9a38ae0544993fbc23349540. Verified ancestry, unchanged projection documentation and script, and exact projection, template, original and page hashes. Owner-authorized operational window 3,500 seconds with new simulator Keychain commitment and separate in-memory Ed25519 signers for base and updates. No release, review or rights expiry inferred.

## Signed inputs

The founder-batch build must explicitly set VITE_FOUNDER_WRITTEN_SET to grade1-review-v2 alongside its signed v1 index, sidecar key and pinned pairs. This selects exactly the two Grade 1 courses for this isolated session. No change to the earlier pair in ordinary founder sessions. Only two base files were signed and loaded under the 33-entry index. Source, geography, safety, religious and education review gates remain open.

| Course | Base bytes | Base assets | Recordings | Update bytes | Units | Lessons | Color pages |
|---|---:|---:|---:|---:|---:|---:|---:|
| Science | 12,931,846 | 205 | 69 | 4,188,281 | 8 | 23 | 81 |
| Pakistan Studies | 14,993,268 | 184 | 48 | 3,852,227 | 8 | 16 | 80 |

From mobile, M is the protected prior inventory directory, A the source worktree and D a private disposable session directory. Select M/rows in original order for g1-science and g1-pakistan-studies into D/subset. Regenerate in a new empty D/png. Bootstrap the isolated app and supply only the genuine simulator commitment and restricted authorization evidence in D/target and D/authorization as in urdu-multi-private.md.

```sh
node tools/grade1-sidecar-plan.mjs "$A" "$M"
swiftc -O tools/urdu-render.swift -o "$D/render"
"$D/render" "$D/subset" "$D/png" > "$D/subpages"
node --experimental-strip-types tools/multi-urdu.mjs "$A" "$D" "$M"
( . "$D/env"; node tools/check-grade1-sidecars.mjs "$D" )
```

All 161 derivative records matched the original ledger. The second verifier checked the signed index, device, deadline, separate key, base and target pins, normalized unit arrays, page order, bytes, hashes and exact frame boundaries. Only invoke the private build with D/env inside the isolated simulator workspace. Vite warned that the statically imported sidecar module could not also split into a dynamic chunk.

## Native evidence

iPhone 17 simulator, iOS 26.5. Xcode Debug build, separate simulator bundle, normal simulator signing. The external driver entered a disposable local profile, supplied files through the actual file inputs, saved unit 2 in both courses and activated Pakistan Studies. It paused a File.slice read after three Science pages committed, then the host verified the exact simulator executable and issued SIGKILL to that process. No cleanup callback ran. Media counts went from 389 base records to 469 with the first update, then 472 at kill. Native SQLite-backed profile unlock and IndexedDB recovery restored 469, including the 80 active Pakistan Studies pages. Both bookmarks and the first overlay remained available. Retrying Science committed 550 records, 161 of them supplemental.

Cold relaunch without incoming chunks retained both bookmarks. Through the actual dashboard and reader the driver switched English, Pashto and Urdu in both courses, counted 39 RTL lesson headings and decoded every one of the 161 expected pages by document and page at width 1024. No Urdu audio controls. Muted original Bella, Adam and OmniVoice playback advanced past 0.6 seconds on each course. Neither original package contains admitted practice rounds. No Grade 1 scoring or practice persistence result is implied. On Science notes zoom reached 400%, scrolled to the bottom, reset to width and returned to 250%. Protected screenshots in output/local/g1sim29 include page.png and zoom-final.png. At high zoom only a portion of the page is visible at once. This was a simulator test with programmatic controls, not a physical touch, manual picker, listening or language approval test.

npm test passed 61/61. npm run build and node_modules/.bin/oxlint src tests tools/grade1-sidecar-plan.mjs tools/multi-urdu.mjs passed, as did oxlint on tools/check-grade1-sidecars.mjs. Ordinary JS scan found no private selector, founder scope, clearance, Urdu picker or document markers. The simulator, four session frames, injected chunks, generated PNGs and local session inputs were retired. No physical phone or other course changes.

Next use a dedicated private Grade 1 Urdu base revision with 27 pages, preserving the original eight and binding 19 draft-backed bodies without fabricated English. Keep the current missing-page rules for legacy packages. Remaining courses require reviewed, individually bound base/target pairs. No public admission or new narration.
