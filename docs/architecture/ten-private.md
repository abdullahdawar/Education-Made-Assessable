# Private Urdu Mathematics cohort for Grades 5 and 6

Base 28da3eb697d635f982fc88ac040db23e84bb22ce. The private-ten-v1 build extends the [eight-course session](eight-private.md) with exactly two private-review course IDs. It preserves the earlier configurations and requires ten distinct session keys separate from the base signer, ten base digests and ten signed update targets. No public trust, physical-device, Urdu narration or assessment changes.

| Course | Units | Lessons | PDFs | Source bytes | Color pages | Original media | Named recordings |
|---|---:|---:|---:|---:|---:|---:|---:|
| Grade 5 Mathematics | 11 | 23 | 88 | 2092051 | 133 | 256 | 69 |
| Grade 6 Mathematics | 8 | 16 | 64 | 1554295 | 96 | 184 | 48 |

## Inputs and verification

Rebuilt the inventory and matched the [remaining input ledger](urdu-remaining-inputs.json) byte for byte. Checked each unit, ordered lesson IDs, English source hashes, draft status and absence of specialist flags. Both Pakistan Studies holds from the prior cohort remain. H1, Islamiyat and all specialist or official exclusions remain intact.

Follow the eight-course procedure with a fresh simulator Keychain commitment, private evidence and 3500-second session. Append only g5-mathematics and g6-mathematics rows in inventory order to the eight-course subset. The ordered source fingerprint is ed9c5748d8e4ec9c6701e2e5b5784378f7a232a19db9ea4ad5ef498dc83afb37. Expected ordered PNG ledger SHA-256 is 747b64a31676ce36f8a154c4651db4a8d45ba84ec8ef90a8112f4b22b62423aa.

~~~sh
python3 tools/urdu-inventory.py "$A" >"$D/rows"
cmp "$M/rows" "$D/rows"
python3 tools/urdu-remaining.py "$M" "$A" | cmp - ../docs/architecture/urdu-remaining-inputs.json
"$F/render" "$D/subset" "$D/png" >"$D/subpages"
cmp "$D/subpages" "$D/expected"
node --experimental-strip-types tools/multi-urdu.mjs "$A" "$D" "$M" private-ten-v1
( . "$D/env"; node --experimental-strip-types tools/check-five.mjs "$D" "$A" )
npm test
npm run build
node_modules/.bin/oxlint src tests tools/multi-urdu.mjs tools/check-five.mjs
git diff --check
~~~

61 tests passed. Type checking, production build, focused lint and diff checks passed. Ordinary JavaScript contained no private migration mode names, founder device marker, written scopes or Urdu document picker marker.

## Session evidence

One disposable iOS simulator produced a fresh Keychain commitment. The ten private updates totalled 55,117,383 bytes including 5,829,782 bytes for Grade 5 Mathematics and 4,232,864 for Grade 6 Mathematics. All 1202 regenerated color preview bindings matched. Independent verification recomputed 33 original index entries against the templates, checked signatures and rejected 100 wrong-key attempts, 90 bad headers, nine invalid policies, production mode and the previous five- and eight-course modes.

An isolated test driver supplied files through the learner inputs. Eleven originals including the Grade 3 English control and ten written updates imported. A damaged Grade 5 update and a replayed Grade 6 update were rejected. Encrypted storage reported 3704 records including 1202 written preview pages. The other 22 original courses were checked at index level only. Manual file selection and physical devices were outside this run.

Cold launch without the import parts returned PASS 229 39 3704/1202. Every new page decoded at 1024 pixels wide and every new RTL lesson body matched its hash. All eleven saved unit bookmarks survived. The earlier eight courses retained their Urdu document selectors and Grade 2 Science retained 1/7 practice progress. The 973 previous previews were independently hash-checked here and fully opened in the preceding session. Bella, Adam and OmniVoice playback advanced muted beyond 0.6 seconds on the first lesson in both new courses and Grade 2 Science. This is playback evidence only. No audio controls appeared on the new Urdu lessons. The simulator and verified disposable copies were retired.

Twelve courses remain in the unsigned queue with 848 PDFs and 1272 previews. Preserve all review gates, including the earlier geographic and religious specialist exclusions. Do not re-add the 368 preexisting Urdu PDFs.
