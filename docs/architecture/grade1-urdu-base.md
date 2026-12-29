# Grade 1 Urdu private book revision · 29 December

B baseline 2169c9b4b6a4b633eb1b721ac6d2b22cce2303b7. A normalized projection from d5f5cf023f3174f4f92840db63f7683db9b43df1, exact input SHA-256 bc1d387340486439c6584c510c250639732eb315cf9af6acc70efdc9f7114fac. Isolated owner-authorized simulator QA only. The 19 draft-backed additions still require educator and language review. No public clearance, physical transfer or real learner.

## Contract

Use a dedicated founder-batch build with VITE_FOUNDER_WRITTEN_SET=urdu-base-v2, exactly one pinned g1-urdu pair and signed scope founder-urdu-base-v2. The original 33-entry index stays version 1. The 13,337-byte legacy course retains its eight original Urdu pages and one illustration. Its original 19-gap rules are unchanged. This course had no recordings or admitted practice rounds.

The signed update carries the entire canonical revision 2 book and 12 ordered unit resource sets. The app verifies the device commitment, expiry, signed manifest pair and three independent SHA-256 pins before staging.

- Original book 1c8f6437bd0c4a5e050bbbaa245b8d0c1ddb4be2bb795b4faf178ac3c6559a5c
- Revised book a11cfb5203d74301a18bb2c7b4972d64d404e6e1854b44cab138571ffde610f2
- Ordered unit metadata 3ccb24afebf3a7a7dacbc6d220c76070e9a51ff3d54a474c330dbdf1a0c82907

All eight original page objects must match exactly. The first nine units contain two pages each and the last three contain three each. Every body is Urdu only. The Reader uses the verified revision when active and retains the encrypted original for media verification. Only this revision hides the legacy missing-page messages. Unit titles come from the written projection. Missing Urdu headings display Urdu lesson numbers without changing signed source data. No invented English, Urdu speech, substitutions or credit.

## Reproduction and evidence

Use the protected inventory and simulator bootstrap procedure in grade1-native-recovery.md. Select only g1-urdu draft rows in ledger order. Render into a fresh directory. The simulator commitment, authorization evidence, private environment and short-lived frames must stay outside Git. Use fresh independent in-memory keys and the 3,500-second QA access window.

```sh
node tools/grade1-sidecar-plan.mjs "$A" "$M"
swiftc -O tools/urdu-render.swift -o "$D/render"
"$D/render" "$D/subset" "$D/png" > "$D/subpages"
node --experimental-strip-types tools/multi-urdu.mjs "$A" "$D" "$M" urdu-base-v2
( . "$D/env"; node --experimental-strip-types tools/check-urdu-base.mjs "$D" )
```

96 PDF documents produced 120 color pages totaling 5,089,290 PNG bytes. Ordered page ledger SHA-256 61f5cc841e1169d31bc0919e8c1e9bae7e93c87f89f9849d3460b3da41dfb4fd. The 5,129,336-byte update contains a 40,038-byte signed header plus eight framing bytes. Independent checks passed for both signatures, book, all page bindings and 13 rejections including ordinary mode, wrong scope, wrong revisions, wrong base, expired metadata, extra audio, altered order and injected language.

iPhone 17 simulator, iOS 26.5, separate Xcode Debug app. An external driver used the real founder profile and library file inputs. The original missing-text notice appeared before upgrade. The driver selected unit five, verified the illustration, rejected a corrupt final byte, reopened the saved unit, activated the valid update, rejected replay and verified the illustration again. Cold relaunch with no incoming chunks and network connections denied retained unit five. The driver compared SHA-256 of every displayed RTL paragraph against the ordered projection, 27/27 matches. All 120 images decoded at width 1024 with expected document and page labels. No audio controls appeared. Manual picker and touch gestures remain untested. Private screenshots under output/local/urbase29. Simulator, signed frames, injected chunks, rendered PNGs and temporary signing inputs retired.

npm test 61/61, npm run build, node_modules/.bin/oxlint src tests tools/grade1-sidecar-plan.mjs tools/multi-urdu.mjs tools/check-urdu-base.mjs and git diff --check passed. Ordinary JavaScript contained none of the scanned private scopes, revision digest, selector or picker markers. Vite retained the existing static/dynamic sidecar import warning.

## Next boundary

Use the all-grade inventory to assemble individually reviewed base/target pairs under one versioned private policy. Bind the existing four bilingual test pairs and the Urdu-only revision as distinct scopes. Keep unselected courses readable with their original pins. Prove coexistence and mixed-profile recovery before adding another course. Do not re-add the 368 existing Urdu PDFs or lift Grade 1 Mathematics H1, Islamiyat or specialist holds.
