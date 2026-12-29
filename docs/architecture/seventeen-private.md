# Private written Urdu cohort for upper grades

Stream B started from a33afd50e2538340b422c8f30f84e492d129e6e2. The build-time private-seventeen-v1 cohort adds seven private-review courses to the [existing ten](ten-private.md). Each device session pins an original signed index and a distinct signing key, base digest, target digest and frame length for each written update. The set is fixed in source. Neither folder discovery nor incoming metadata can add a course. Prior five-, eight- and ten-course policies retain their exact membership.

| Course | Units | Lessons | PDFs | Color previews | Original assets | Original recordings |
|---|---:|---:|---:|---:|---:|---:|
| Grade 4 Computer Science | 4 | 12 | 32 | 56 | 108 | 36 |
| Grade 4 Pakistan Studies | 11 | 36 | 88 | 146 | 308 | 103 |
| Grade 4 Science | 10 | 30 | 80 | 130 | 276 | 90 |
| Grade 5 Computer Science | 5 | 10 | 40 | 60 | 115 | 30 |
| Grade 5 Pakistan Studies | 9 | 18 | 72 | 108 | 207 | 54 |
| Grade 5 Science | 10 | 21 | 80 | 121 | 233 | 63 |
| Grade 6 Computer Science | 5 | 10 | 40 | 60 | 115 | 30 |
| Added | 54 | 137 | 432 | 681 | 1362 | 406 |

## Source checks

The current inventory and [review input ledger](urdu-remaining-inputs.json) matched byte for byte. Checked source resource and PDF hashes, ordered unit and lesson IDs, English body SHA-256, Urdu draft bindings and review status. The seven additions had no specialist flags. Retain the original 368 Urdu PDFs separately. No Urdu narration or generic voice substitution.

Use the protected procedure from the preceding cohort with a new simulator commitment and private evidence, a 3500-second session and no phone action. Append only the seven courses above in table order, retaining each course's inventory order. Generate expected by selecting the matching page rows in PDF order from the pinned full inventory. Ordered source fingerprint ffbcf855d164500d0ad80aef4c775229440a28c7c5b18ba4a1aa28382e0a1656. Combined color ledger SHA-256 b9782b3ee37c1f4d6d317cd6b05fd465728e2de8ce391f8b17646e1c0e99ab01.

~~~sh
python3 tools/urdu-inventory.py "$A" >"$D/rows"
cmp "$M/rows" "$D/rows"
python3 tools/urdu-remaining.py "$M" "$A" | cmp - ../docs/architecture/urdu-remaining-inputs.json
"$F/render" "$D/subset" "$D/png" >"$D/subpages"
cmp "$D/subpages" "$D/expected"
node --experimental-strip-types tools/multi-urdu.mjs "$A" "$D" "$M" private-seventeen-v1
( . "$D/env"; node --experimental-strip-types tools/check-five.mjs "$D" "$A" )
npm test
npm run build
node_modules/.bin/oxlint src tests tools/multi-urdu.mjs tools/check-five.mjs
git diff --check
~~~

63 tests passed, including explicit membership of all four cohorts and rejection of unknown cohort names. Type checking, production build, focused lint and diff checks passed. Ordinary JavaScript contained none of the private migration modes, written scopes, founder device marker or Urdu document picker marker.

## Remaining holds

Five whole courses remain outside written migration, accounting for 52 units, 416 PDFs and 591 previews. No unblocked course remains in this inventory. The smallest potential next cohort is Grade 3 Pakistan Studies after verified geographic review of pak3-maps-and-cardinal-directions, updated evidence and fresh pins. Do not automatically admit after a metadata change.

- Grade 1 Mathematics has H1 restrictions on all 13 units.
- Grade 2 Pakistan Studies requires geographic review of pakistan-map-flag and religious review of festivals-shared-respect and repair-and-fairness.
- Grade 3 Pakistan Studies has the single geographic hold above.
- Grade 6 Pakistan Studies requires geography, history and civics review on ten units plus religious history review of early-islamic-civilisation.
- Grade 6 Science requires scientific safety review of all twelve units.

The six Islamiyat courses remain separate and held. No official assessment, credit, specialist, language or public admission changes.

## Private session evidence

The 17 signed updates totalled 87,102,186 bytes, including 31,984,803 new bytes. The independent check recomputed 33 original index entries against the pinned templates, verified all 1883 rendered bindings and rejected 289 wrong-key attempts, 153 invalid headers, 11 invalid policies, production mode and the three earlier cohort modes.

An isolated simulator driver supplied 18 original files including Grade 3 English as an unchanged control through the learner file inputs. All 17 written updates installed. A damaged Grade 4 Computer Science update and a replayed Grade 6 Computer Science update failed. Encrypted media storage reported 5747 records, of which 1883 were written previews. The other 15 original courses were checked at index level only. This automated test did not exercise a physical phone, manual Files selection or listening review.

### Recorded playback regression

The first run timed out on Bella. A follow-up selector initially targeted the unit notes instead of the lesson. With the driver scoped to the first lesson heading, a rapid preference save and recording open reproduced a detached audio element with its source cleared and a replacement node present. The vault clones objects on save. A new descriptor reference caused the media effect to revoke its URL even when the authenticated recording had not changed.

The founder-batch player now retains that element for an unchanged media set, key, recording descriptor, course revision, source hash and lesson body. Initial verified reads and the other build paths are unchanged. A regression test covers cloned state, expired rights, changes of key, media ID, locale, voice, file, lesson, course and revision. The corrected driver verified the pressed choice and checked that the same connected audio element advanced past 0.6 seconds. Bella, Adam and OmniVoice passed on the first lesson of all seven additions and Grade 2 Science, muted. This confirms playback advancement only.

Final cold launch on the corrected build with package inputs absent returned PASS 681 137 5747/1883. All 681 additional previews decoded at 1024 pixels wide. The 137 new RTL lesson bodies matched expected hashes, with no Urdu audio controls. All 18 saved unit positions, ten prior written document selectors and Grade 2 Science practice progress at 1/7 were verified. Some positions were deliberately changed during troubleshooting and saved again before this final cold check. Previous previews were hash-checked, without repeating their full native page traversal. The isolated simulator and verified session copies were retired.
