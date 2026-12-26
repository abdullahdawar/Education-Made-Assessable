# Skydive audit and unified EMA classroom

[Unified classroom](http://127.0.0.1:5626/) runs on loopback with its own MySQL profile, `unified-local`. The existing grade-specific and V3 profiles remain independent. This classroom uses the shared V2 learning journey. The V3 offline integration branch is maintained separately.

| Grade | Courses | Units | Lessons | Live papers |
| --- | ---: | ---: | ---: | ---: |
| 1 | 6 | 63 | 166 | 0, historical hold |
| 2 | 6 | 60 | 142 | 12 |
| 3 | 6 | 65 | 166 | 12 |
| 4 | 7 | 72 | 218 | 14 |
| 5 | 7 | 61 | 125 | 14 |
| 6 | 7 | 58 | 124 | 14 |
| **Total** | **39** | **379** | **941** | **66** |

The bundle contains 379 illustrations, 380 activities, 2,368 configured rounds, 663 notes PDFs, 4,641 homework PDFs and 948 active private unit forms. The [consolidated inventory](grades-1-6-curriculum-inventory.json) retains historical counts of 189 Grade 1 forms and 12 Grade 1 papers. They remain excluded from the runtime import. Grade 6 contributes 816 PDFs, 174 private unit forms and all fourteen papers. Its seven authored courses passed their technical browser suites. Formal alignment and independent review are recorded separately. [Grade 6 ledger](grade-6-completion-ledger.json) · [Stream B metadata](grade-6-stream-b-inventory.json)

## Audit evidence

The inspected Skydive changes were a Grade 6 handoff, disposable imports and browser logs, plus the local narration profile and health scripts in `integration/ema-v3`. The earlier Grade 6 regressions failed on empty courses. The corrected Pakistan Studies run and later 39-course sample passed. The first Pakistan Studies browser result used a Grade 3 selector, so the corrected Grade 6 run supplies the evidence. The initial Grade 6 Science audio check had no first-unit tracks. Its narration queue is continuing and the unified Grade 6 playback sample uses Computing. The unrelated answer-key removal planning draft in the canonical checkout remains local.

The integration branch's Go tests, vet, frontend tests, lint and production build passed. The narration preflight accepted all 178 source-matched files from the tested Grade 5 English manifest. Grade 6's shared tests, lint, build, Go tests and vet passed. The consolidated private import and Grade 6 strict curriculum and offline checks passed. The unified browser regression passed all 39 course samples, including two distinct first-unit submissions in each Grade 2–6 course, locked next-unit narration and the Grade 1 hold.

## Narration

Skydive's original loopback profile pointed to the Grade 5 English manifest and its Grade 5 asset and curriculum bundle. The unified profile uses the six-grade bundle and validates each recording against its lesson hash, media hash, voice policy and any required Pashto admission. Narrator IDs include configuration and review class because the backend assigns one configuration to each ID. This prevents one grade's validated version from making another grade's version stale. Original voice labels are retained in the player.

The confirmed registration snapshot had 567 Bella tracks, 567 Adam tracks, 388 OmniVoice tracks and 16 experimental Urdu tracks. Workers continue to add tracks. The private local inventory records grade, subject, lesson, language, voice, hashes, original file locations and unmatched sources. Its sibling manifest is the import payload. Both sit under `output/local/unified-classroom`. Continuing registration imports matching audio without rebuilding curriculum or restarting the website. Pending jobs and religious, Urdu production voice, native-language and distribution holds remain visible.

Browser playback, pause, seeking and completion passed at 390 and 1440 px for Bella, Adam and OmniVoice across all six grades and for Grade 1 Fasih and Aegis Urdu. The sample verified refresh and the protected next-unit narration endpoint. At the tested snapshot 154 initially accessible tracks passed HTTP Range, MIME type and private cache-header checks. All imported files were checked against their media and source hashes. Later-unit endpoint playback was sampled through the progression suites.

## Local operation

Run from the Grade 6 worktree:

```sh
bash scripts/unified-classroom.sh start
bash scripts/unified-classroom.sh health
bash scripts/unified-classroom.sh stop
bash scripts/unified-classroom.sh restart
bash scripts/unified-classroom.sh refresh-audio
```

The local profile configuration, private manifests, generated resources and database stay outside Git. The startup command uses the existing private consolidated assets and database. The desktop launch agents keep the classroom running and refresh narration registration on a three-minute interval. The Grade 6 narration queues wait for the active Grade 5 workers where they share the renderer.

A controlled restart reattached the same MySQL profile and retained 87 test attempts, 1,134 English registrations, 388 Pashto registrations and 16 Urdu registrations. Both server listeners returned on loopback.

## Grade 4 source reconciliation

The tracked source at 6cd020a omitted nine Islamiyat units and one Pakistan Studies unit from the saved unified bundle. Restored both subject files and both Grade 4 inventories byte-for-byte from 48320e3d8f7f00ecdbc53f72da8b4783d4c1806d. The saved unified bundle has 39 courses and 379 units. The live server was offline during this check.

To reproduce, join the Grade 4 rows of the private unified import to curriculum/grade-4-v2 by subject and slug. Compare positions, lessons, objectives and activities. Compare each UTF-8 lesson body and resource file SHA-256 against grade-4-stream-b-inventory.json. All 72 units matched. A disposable Grade 4 import excluding assessments and examinations returned the same ordered slugs from all seven learner course endpoints, including 15 Islamiyat and 11 Pakistan Studies units.

Source presence and internal technical acceptance confer no distribution authority. All seven Grade 4 courses retain pending educator and distribution approval. Native listening, religious wording and qualified recitation review, media rights, assessment controls and the Grade 1 H1 hold remain in force. This check did not approve any signed package or change live records.
