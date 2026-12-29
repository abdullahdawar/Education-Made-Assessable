# Private written Urdu cohort 2

Started from 73c386d0ce8cf821782d29885f733c08d879ec22 on integration/ema-v3. The new private-eight-v1 build pins the [original five](five-private.md) and exactly these three additional courses. Each of the eight targets uses a separate session signing key. The 33-entry index uses its own key. The five-course build retains its original restrictions.

| Additional course | Units | Written lessons | Source PDFs | Color pages | Original assets | Named recordings |
|---|---:|---:|---:|---:|---:|---:|
| Grade 2 Mathematics | 13 | 38 | 104 | 142 | 356 | 114 |
| Grade 3 Mathematics | 12 | 35 | 96 | 155 | 319 | 105 |
| Grade 3 Science | 12 | 24 | 96 | 144 | 276 | 72 |
| Total | 37 | 97 | 296 | 441 | 951 | 291 |

## Decisions and source checks

The current inventory matched the pinned inventory byte-for-byte. Regenerating the [17-course input ledger](urdu-remaining-inputs.json) produced SHA-256 894111c78fe852f086ebc3c03d6094d35e5354f3333c93a14ad56aaaab30df0b. The three additions had private-review status, matching resource hashes, unit order, lesson IDs, English source hashes, written body bindings and PDF digests. No review authority is inferred.

Two whole-course upgrades remain excluded. Grade 2 Pakistan Studies requires geographical review for pakistan-map-flag and religious specialist review for festivals-shared-respect and repair-and-fairness. Grade 3 Pakistan Studies requires geographical review for pak3-maps-and-cardinal-directions. No partial units, H1, Islamiyat, official assessments, Urdu narration, public admission or physical phone changes. Do not duplicate the 368 existing Urdu PDFs.

## Reproduction

Use the protected procedure in five-private.md with a fresh simulator commitment, private authorization record and empty output directory. Append rows for g2-mathematics, g3-mathematics and g3-science in inventory order to the five-course subset. The combined ordered course, unit, manifest and PDF fingerprint is 301e883b3dcd9e22a93e7865d1f8b44058af9f43f82b5a3391846b2c1f7703c7.

~~~sh
python3 tools/urdu-inventory.py "$A" >"$D/rows"
cmp "$D/rows" "$M/rows"
python3 tools/urdu-remaining.py "$M" "$A" | cmp - ../docs/architecture/urdu-remaining-inputs.json
"$F/render" "$D/subset" "$D/png" >"$D/subpages"
cmp "$D/expected" "$D/subpages"
node --experimental-strip-types tools/multi-urdu.mjs "$A" "$D" "$M" private-eight-v1
( . "$D/env"; node --experimental-strip-types tools/check-five.mjs "$D" "$A" )
npm test
npm run build
node_modules/.bin/oxlint src tests tools/multi-urdu.mjs tools/check-five.mjs
git diff --check
~~~

F is the prior private renderer directory. Generate expected by selecting the full pinned color ledger rows by PDF digest in subset order. The expected combined SHA-256 is 358228327eed6f65e963b5b04b890cf18aac6c0d5b9c23dad2c0d6ad1299ff36.

## Checks and limits

The aggregate signed update size was 45,054,737 bytes. The three additions accounted for 18,942,325 bytes. The verifier compared all 33 session entries against the pinned templates, checked 973 page bindings and rejected 64 wrong-key attempts and 72 bad headers. It rejected the eight-pair config in production and five-course mode, plus nine invalid policies covering missing pairs, index-key substitution, duplicate keys and digests, H1, Islamiyat and both specialist-held courses.

The 61 tests, type check, production build, focused lint and diff check passed. An ordinary production JavaScript scan found no private migration mode, scope, founder-device or Urdu document picker markers. The verifier exposes the policy function only inside an in-memory test build.

The isolated simulator used a fresh Keychain commitment and 3500-second session. A local driver supplied nine original files and eight updates through the learner file inputs. The first run queried the practice card too early. Waiting for the rendered control resolved the driver failure without application changes. The session rejected a damaged Grade 2 Mathematics update and a replayed Grade 3 Mathematics update. Encrypted media storage reported 3035 entries including 973 Urdu pages. Grade 3 English served as unchanged control. The remaining 24 original courses were checked at index level only. This was automated simulator testing, without manual file selection, physical-device testing or listening review.

Cold launch with import parts absent returned PASS 973 224 3035/973. All 85 upgraded units opened, 973 preview images decoded, and 224 RTL lesson bodies matched their expected hashes, including 97 new bodies. All nine unit bookmarks and Grade 2 Science 1/7 practice state survived. Muted Bella, Adam and OmniVoice playback advanced beyond 0.6 seconds in Grade 3 Science and Grade 2 Science. Urdu had no audio controls. The simulator and verified disposable session copies were retired.

14 courses remain in the unsigned review queue with 1000 PDFs and 1501 previews. The two Pakistan Studies holds remain in that count. Review the next exact source pairs independently before any further private admission.
