# Focused learner polish · local checkpoint

Built on df900eda639c89df8daebd90c6895ea162e01a51. No remote operations in this stage. Keep the pending read-along commit and this checkpoint together. The verified two-commit incremental bundle at output/local/int/learner-polish.bundle requires c3364d2afb702db45e32c0866afef04af729dead.

Grade 1 retains the illustrated shelf and saved lesson. Grades 4–6 use a compact study layout with an original landscape, subject label and unit count taken from the installed, unexpired reader. The link moves keyboard focus to the reader. The count represents book size, never completion. Local practice uses a check mark for a correct answer and a lightbulb for a retry, alongside the existing feedback. A short lesson entrance and one-time icon motion run only with no reduced-motion preference. No changes to grading, storage, speech, admission, recovery or H1.

Private English Unit 2 evidence is in output/local/int/polish-gallery.html. The 30 local captures include library, reading, practice, retry and correct states at 390 × 844, 768 × 1024 and 1280 × 900 for Grades 1 and 6. Tests checked horizontal overflow and disabled article and icon animations under reduced motion, enabled lesson and success animations under normal motion, keyboard retry and success, and axe WCAG 2 A/AA tags at widths 390 and 1280. Grade 1 also checked saved-section focus after cold restart and signed update. Grade 6 represented the shared upper-grade layout. Grades 4 and 5 were not exercised separately. No native-device, educational, linguistic or release sign-off.

Disposable signed TestPilot passed for Grade 6 in 55.19 s (58 units, 350 distinct rounds, seven updates) and Grade 1 in 89.80 s (63 units, 221 distinct rounds, six updates). Both used the isolated socket-only database and synthetic profiles. The harness checked empty official credit, offline reopen and reconnect. Both mobile builds, all four axe checks, 20 mobile tests, lint and diff checks passed. These repeat prior rounds. The staged total remains 1,880.

From ema-int with other batch variables unset, use the local private exports and run sequentially.

```sh
EMA_G6_ASSETS="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/unified-classroom && pwd)" EMA_G6_REVIEW="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/grade6-acceptance && pwd)" EMA_UX=polish bash backend/integration/verify.sh >output/local/int/polish6.log 2>&1
EMA_H1_HANDOFF="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/grade1-stream-b && pwd)" EMA_UX=polish bash backend/integration/verify.sh >output/local/int/polish1.log 2>&1
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test >../output/local/int/polish-unit.log 2>&1)
git diff --check
```

# Grade 1 · Local voice read-along

Integration baseline c3364d2. A's 6cd020a timing contract informed exact half-open UTF-16 offsets. This path consumes browser events on the exact signed lesson text. It neither reads recorded timing metadata nor generates cues. Only an installed voice matching the displayed body language can play. Grade 1 highlights use a CSS Custom Highlight range over the single original text node. This preserves selection, punctuation, direction and screen-reader text without a live announcement per word or animation.

An event must name a word, supply integer UTF-16 start and positive length, match a complete word with grapheme-safe edges and advance within the current utterance. Invalid or out-of-order events clear the range. No interpolated start, duration or end. A mark lasts until the next event or control change, so silence between words cannot be distinguished. Missing segmentation, highlighting APIs or usable boundaries leave text plain. A missing voice displays an unavailable message. Playback errors, cancellation and unmount clear the active range. A paused reader waits for a new event on resume.

## Private verification

The optional real browser case uses the Grade 1 safe handoff in a disposable signed learner profile. English Unit 2 was opened offline. The test observes trusted browser callbacks while forwarding the native speak call unchanged. It records event names, offsets, reported elapsed values and performance.now() receipt times without lesson text. Screenshots are local only in output/local/int/speech-word.png, speech-paused.png and speech-unavailable.png. Native speech output was not acoustically measured or assessed for pronunciation. No media, timing track, assessment, credit, H1 or other admission changes.

Chrome 159.0.8154.113 on this Mac reported 41 local English voices and no local Pashto or Urdu voice. Daniel (en-GB) and Samantha (en-US) emitted genuine word boundaries. A complete Daniel pass lasted 9,090 ms from browser start to end using the monotonic receipt clock. The first four boundaries arrived at +43, +332, +865 and +1,153 ms for offsets [0,4), [5,14), [15,19) and [20,22). 25 of 29 word events matched exactly. Four included punctuation at indexes 38, 50, 81 and 146 and were intentionally skipped. These are observations for one run only. Never use these values as playback cues.

Real browser coverage includes listening, pause and resume events, replay, stop, voice change, lesson change, language change, missing Pashto voice, natural end and offline cold reopen. An initial rapid cancellation run failed to resume highlighting after a language switch. The controller now clears residual pending or speaking state before starting. The final test covers both an active switch and cancellation during startup. Pashto and Urdu word playback remain unverified. Synthetic tests separately cover UTF-16, combining marks, RTL, invalid spans, missing capability, errors, changed source, pause and stale callbacks.

Final signed TestPilot passed in 98.10 s. All six downloads and signed updates, 63 offline units, 328 language bodies, 221 local rounds in two languages (442 executions), cold restart and empty-outbox reconnect passed with zero official definitions, events or credit. Mobile build, lint, all 20 mobile tests including four synthetic speech tests, two export checks, V3 Go unit tests, integration vet and diff checks passed. No native device or recorded alignment claim. Stop at this checkpoint.

Run from ema-int with the safe export and local projection-23 retained. The opt-in browser test requires these Mac voices and Chrome with native boundary and highlight support. Leave other batch variables unset.

```sh
export EMA_H1_HANDOFF="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/grade1-stream-b && pwd)"
EMA_SPEECH_TEST=1 bash backend/integration/verify.sh >output/local/int/speech.log 2>&1
python3 -B mobile/tools/test_h1_export.py -v
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test >../output/local/int/speech-unit.log 2>&1)
(cd backend && go test -count=1 ./internal/v3 && go vet ./integration)
git diff --check
```

# Stage 4a · Grade 1 reading journey

Baseline fdb503e. Private V3 browser work only. The Learning World reference at 74fa0cd informed the cream palette, dark indigo, illustrated subjects and original inline reading panda. No V2 merge, remote assets, additional dependency or curriculum changes.

The six Grade 1 subject buttons use text and a selection tick in addition to colour. The lesson language selects English, Pashto or Urdu subject labels. English controls remain in the interface. The labels need independent language review. Motion is limited to hover on devices without a reduced-motion preference.

In English Unit 2, save the second lesson (English reading and worked example), switch to another unit, lock, then reopen offline. Continue reading focuses the saved heading. The optional encrypted profile field readingPlace stores course, unit and page IDs. It is independent of the existing per-course unit bookmark. The card resolves IDs against an installed, unexpired book. A missing page or expired book hides the card. Reading and practice never grant completion through this action.

## Evidence

The private screenshot gallery is output/local/int/ux-gallery.html. The 24 local PNGs use ux-{before,after}-{library,reading,activity}-{390,768,1280}.png plus after-only feedback and success states. The verified sizes are 390 × 844, 768 × 1024 and 1280 × 900. Images stay in ignored local storage and contain only the disposable learner path. Baseline captures preceded the UI changes. The retained after test checks horizontal overflow, keyboard save and return, focus, language switching, keyboard retry and success, plus saved-section navigation after the signed revision change.

Signed baseline TestPilot passed in 68.87 s. The final signed run passed in 75.21 s, including axe WCAG 2 A and AA tag checks on the resumed English screen at widths 390 and 1280 with no reported violations. This is not a full accessibility review. The private loopback harness used disposable Chrome profiles and socket-only ema_v3_backend_test. All six Grade 1 downloads and updates, 63 offline units, 328 localized bodies, 221 local rounds in two languages (442 executions), cold restart and empty-outbox reconnect passed. Zero official definitions, events or credit. Build, 16 mobile regression tests, two export exclusion checks, lint, V3 Go unit tests, integration vet and diff checks passed.

The H1 guard remains unchanged. Only the approved-for-testing export boundary was used for the signed run. No held Counting forms, new resource admissions or official progression. The separate legacy reference pilot was not run. The reader uses installed local speech synthesis where available. Playback, native devices, recordings, linguistic quality, classroom acceptance and release readiness are unverified. The Grade 2 and wider parity gaps below remain open. Stop after this journey.

## Reproduction

From ema-int with other batch variables unset, retain the local projection-23 labels and the pinned private safe exports. The before capture used EMA_UX=before with initial instrumentation against fdb503e. The current test only generates after captures.

```sh
export EMA_H1_HANDOFF="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/grade1-stream-b && pwd)"
EMA_UX=after bash backend/integration/verify.sh >output/local/int/ux-audit.log 2>&1
python3 -B mobile/tools/test_h1_export.py -v
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test >../output/local/int/ux-unit.log 2>&1)
(cd backend && go test -count=1 ./internal/v3 && go vet ./integration)
git diff --check
```

# Stage 3c · Grade 2 five-pick checkpoint

Baseline c51461b. The private Urdu reader and Grade 2 converter admit exactly these five-pick configurations. Each passed tile count, Undo, incorrect feedback and successful retry through the signed offline reader.

| Unit | Round | Tiles |
| --- | --- | ---: |
| urdu2-joining | round-5 | 6 |
| urdu2-joining | round-7 | 7 |
| urdu2-punctuation | round-5 | 7 |

The first sequence reuses a tile. The renderer compares five indices directly and never enumerates combinations. This verifies ordered tile selection only. The submission validator still requires at most four picks, six tiles and 256 combinations. No official progression, credit, media admission or hold changes.

Preserved TestPilot passed in 46.20 s (Chrome case 33.8 s). Reconciled all 60 offline unit counts and six signed updates against the [original Grade 2 ledger](grade2-reader-evidence.json) plus the seven four-pick and three five-pick log entries. All ten original selection-limit gaps are covered locally. Grade 2 now has 182 of 420 rounds (84 English, 70 Urdu, 28 Pakistan Studies), bringing staged coverage to 1,880. Still held or unsupported are 98 illustration-dependent, 91 specialized Mathematics and 49 religious rounds. Stop here.

Use the same Grade 2 resource variables documented below. The original browser run and 16-test log were preserved. On resume the local evidence check, lint, all 16 mobile tests and diff checks passed again. Negative cases cover submitted rounds, mismatched grade and unit, grids, invalid picks and incorrect tile counts.

```sh
bash backend/integration/verify.sh >output/local/int/g2-five.log 2>&1
grep '^PASS local-five ' output/local/int/g2-five.log
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test >../output/local/int/g2-five-resume.log 2>&1)
git diff --check
```

Earlier evidence follows.

# Stage 3c · Grade 2 local practice increment

Baseline 205833f. The pinned Grade 2 source and [prior per-unit evidence](grade2-reader-evidence.json) are unchanged. Apply the following seven additional local passes to the original 172. Each was previously counted under selectionLimit. Browser checks exercised wrong feedback, retry and correct feedback on every added sequence.

| Unit | Rounds | Tested language |
| --- | --- | --- |
| urdu2-joining | 4 | Urdu |
| urdu2-grammar | 7 | Urdu |
| urdu2-punctuation | 6 | Urdu |
| urdu2-writing | 3, 6 | Urdu |
| urdu2-notices | 4 | Urdu |
| government-rights-services | 7 | Pashto |

The Grade 2 converter now admits six tiles with exactly four picks in the local reader. This path compares one ordered sequence directly. It never enumerates the 1,296 possible strings. The submission validator retains the 256-combination limit. No form, event, credit, media, progression or API change. Tile selection does not establish drag gesture equivalence.

179 of 420 Grade 2 rounds passed (84 English course, 67 Urdu course, 28 Pakistan Studies). Staged cumulative total 1,877. Remaining nonreligious gaps are 98 illustration-dependent, 91 specialized Mathematics and three five-pick rounds (urdu2-joining 5 and 7, urdu2-punctuation 5). The 49 religious holds remain. Stop at this checkpoint. If selected next, review the three five-pick configurations against the existing four-pick and six-tile limits before any scope change.

TestPilot passed in 45.31 seconds, Chrome in 32.2 seconds. All 60 unit log counts matched the earlier ledger plus these seven additions. Six signed downloads, cold offline bookmarks, reconnect, six signed updates and zero official practice definitions, events and credits passed in the disposable harness. Build, lint, 15 mobile tests and diff checks passed. The new regression checks that the submitted path rejects the local exception.

Use the same Grade 2 resource roots as the earlier checkpoint with other batch variables unset.

```sh
export EMA_G2_ASSETS="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/unified-classroom && pwd)"
export EMA_G2_REVIEW="${EMA_G2_REVIEW:?absolute path to grade2-review}"
bash backend/integration/verify.sh >output/local/int/g2c.log 2>&1
grep '^PASS local-four ' output/local/int/g2c.log
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test >../output/local/int/g2c-unit.log 2>&1)
git diff --check
```

# Stage 3b · Grade 1 safe export integration

Integration baseline fe65f5b. Stream A f62db2c3233977f942a57577c87e668310482147. Only the unsigned source map and two safe local exports were read from A. The converter pins all three file digests and checks canonical IDs, localized SHA-256, prior matches and differences against the unchanged B crosswalk. H1 remains held. [Per-unit offline evidence and excluded Pashto IDs](grade1-export-evidence.json) records hashes and counts only.

| Course | Units | English | Pashto | Urdu | Local rounds |
| --- | ---: | ---: | ---: | ---: | ---: |
| English | 12 | 45 | 44 | 0 | 84 |
| Islamiyat | 10 | 20 | 10 | 0 | 0 |
| Mathematics | 13 | 35 | 35 | 0 | 64 |
| Pakistan Studies | 8 | 16 | 16 | 0 | 24 |
| Science | 8 | 23 | 23 | 0 | 25 |
| Urdu | 12 | 27 | 26 | 8 | 24 |
| Total | 63 | 166 | 154 | 8 | 221 |

All 166 canonical lessons now have an English body, including the 34 earlier gaps. The 12 conflicting Pashto bodies remain excluded pending source reconciliation (ten Islamiyat, English 07 concept and Urdu 09 story-order). Nineteen Urdu lessons lack Urdu text. Where a requested locale is absent, English fallback does not count toward locale coverage.

The 50 supplied public configurations cover 221 distinct rounds, exercised in both English and Pashto. The reader selects the practice language from the first round independently of lesson language and validates all rounds against that language set. Urdu practice falls back to English. Tests check localized prompts, first-round retry and correct feedback for each ordered tile sequence. For 88 rounds without explanations the player displays the successful selection sequence. Activity state is transient. Counting, number-names, maths-10 and all ten Islamiyat units have no admitted configuration. Across staged grades this adds 221 to 1,649 distinct local rounds. Earlier grade results were not rerun here.

No change to official credit, held assessments, religious review, language approval, media or distribution rights. No PDF, illustration or recording delivery. The tracked unified snapshot still needs coordinated repair of ten Grade 4 units. Stop at this dependency checkpoint.

## Verification and reproduction

TestPilot passed in 64.98 s, Chrome case 54.2 s. Verified six signed revision 3 downloads with a disposable authenticated learner and local test key, exact offline text and direction for 328 admitted bodies, 442 round executions, last-unit bookmarks across cold offline restart, empty-outbox reconnect and six signed revision 4 updates with unchanged content. The isolated database check required zero official practice definitions, events and credits. Two export tests and 14 mobile regression tests passed, as did build, lint, integration vet and diff checks. Log counts were checked against each audit row. No full earlier-grade pilot rerun or native-device claim.

From ema-int with the prior local projection-23 retained for unit labels and all other batch variables unset, use a fresh directory. The original audit was h1-1xSeGg.

```sh
export EMA_H1_HANDOFF="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/grade1-stream-b && pwd)"
umask 077
dest=$(mktemp -d "$PWD/output/local/int/h1-XXXXXX")
python3 -B mobile/tools/h1_export.py "$dest" "$EMA_H1_HANDOFF"
bash backend/integration/verify.sh >output/local/int/h1-export.log 2>&1
python3 -B mobile/tools/test_h1_export.py -v
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test >../output/local/int/h1-export-unit.log 2>&1)
(cd backend && go vet ./integration)
git diff --check
```

Earlier reports below retain their historical scope.

# Stage 3b · Grade 1 source coverage remains partial

Baseline 9feb219. Private regression and source fixtures use separate disposable learners and signing keys. Keep the prior 39-course, 379-unit result scoped to reading projections. The unified tracked snapshot still lacks nine Grade 4 Islamiyat units and one Pakistan Studies unit. Coordinate that repair later.

[Lesson crosswalk](grade1-lesson-crosswalk.json) covers all 166 canonical lesson IDs. Each prior list names legacy section IDs within the same canonical unit. Each hashes map admits only tested bodies for the separate source fixture. Empty hashes mean no supported body was verified. A link alone establishes neither text equality nor educational equivalence.

| Subject | Old sections | Source lessons | Tested lessons | English bodies | Pashto bodies |
| --- | ---: | ---: | ---: | ---: | ---: |
| English | 36 | 45 | 11 | 11 | 1 |
| Mathematics | 66 | 35 | 35 | 4 | 32 |
| Science | 23 | 23 | 23 | 22 | 20 |
| Pakistan Studies | 16 | 16 | 16 | 16 | 14 |
| Islamiyat | 20 | 20 | 20 | 20 | 18 |
| Urdu | 27 | 27 | 27 | 0 | 27 |
| Total | 188 | 166 | 132 | 73 | 112 |

## Interpretation and next gate

- Mathematics groups models or explanation/example pairs by source lesson. Science 01 uses positional candidates only because both original hashes differ. English 01 maps three fragments to one lesson. English 02–12 map intro to concept and text/model to reading-and-example. Their practice and adult-observation lessons have no prior sections. Thus 144 lessons have candidate links, 22 have none. The original queue comparison matched at least one language on 69 lessons after stripping Markdown emphasis for Counting only.
- The new fixture uses the pinned language-review queue for English hashes, the tracked Pashto audit for written Pashto and unified source hashes where available. All 79 overlapping Pashto source hashes differ from the older queue. Only 69 updated bodies could be verified from pinned lesson materials. The other 43 tested Pashto bodies match the written audit without current unified hash confirmation. Narration metadata is used for comparison only. No recordings or narration-only Urdu excerpts were imported. Labels can fall back to English.
- Stream A needs to supply a lesson-only export with canonical IDs, supported written locales, exact bodies, labels and SHA-256 for the missing pairs in the crosswalk. Prioritize English 01 lesson-1 and the 33 non-concept lessons in English 02–12. English 01 is absent from the new fixture. Verify the current written Urdu presentation separately. No Urdu-language body was admitted. Reconcile the ten unmatched newer Pashto sources before replacing prior projections. Do not infer that every lesson requires every locale.
- H1 inventory supplies activity IDs and types only. Request separately admitted public configurations, including prompts, choices, feedback and permitted local evaluation rules. No Grade 1 rounds added. Keep all official forms, answer keys, candidates, progression, religious, language, rights and media gates closed. The 1,008 PDFs and 63 illustrations were hash checked only.

## Evidence and reproduction

Source TestPilot 19.00 s, Chrome 8.8 s. All 62 admitted units and 185 bodies passed. Original regression TestPilot 18.65 s, Chrome 9.3 s. All 63 units, 188 English and 152 Pashto sections passed. Original text is historical evidence only. Each run checked exact rendered text, locale, direction and fallback per section, six authenticated downloads, cold offline last-unit bookmarks, empty-outbox reconnect, six signed updates with unchanged text and zero official definitions, events or credits. Three admission tests, 14 mobile tests, lint, build, integration vet and diff checks passed.

Use the preserved projection-23 folder. Set EMA_H1_QUEUE to the absolute path of the platform-v2 grade1-language-review/queue.json source-hash metadata. Its digest is pinned in h1_map.py. Leave other grade variables unset.

```sh
export EMA_H1_ASSETS="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/unified-classroom && pwd)"
export EMA_H1_QUEUE="${EMA_H1_QUEUE:?}"
bash backend/integration/verify.sh >output/local/int/h1-source.log 2>&1
(unset EMA_H1_QUEUE && bash backend/integration/verify.sh >output/local/int/h1b.log 2>&1)
umask 077
dest=$(mktemp -d "$PWD/output/local/int/h1-XXXXXX")
python3 -B mobile/tools/h1.py "$dest" "$EMA_H1_ASSETS"
python3 -B mobile/tools/h1_map.py "$dest" "$EMA_H1_QUEUE" output/local/int/h1b.log >output/local/int/h1b-map.json
python3 -B mobile/tools/test_h1_lessons.py -v
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test >../output/local/int/h1b-unit.log 2>&1)
(cd backend && go vet ./integration)
git diff --check
```

Stop at this partial checkpoint. Earlier evidence follows.

# Stage 3 · Grade 6 and consolidated private reader checkpoint

Integration baseline 9750278. Grade 6 source and Stream B inventory are pinned to the verified Grade 6 branch head 1491217e481a1239138780c8d6b1340ea762a627. All 58 preserved units matched canonical positions, IDs, labels and supported text. Source hashes including three excluded Arabic fields, public activities and resource metadata matched the inventory. See [unit results and unsigned comparison hashes](grade6-reader-evidence.json).

| Grade 6 course | Units | Lessons | Local rounds passed | PDFs compared |
| --- | ---: | ---: | ---: | ---: |
| Computer Science | 5 | 10 | 35 | 80 |
| English | 8 | 24 | 56 | 64 |
| Islamiyat | 8 | 16 | 0 of 56, held | 128 |
| Mathematics | 8 | 16 | 56 | 128 |
| Pakistan Studies | 11 | 22 | 77 | 176 |
| Science | 12 | 24 | 84 | 192 |
| Urdu | 6 | 12 | 42 | 48 |

The English and Urdu courses use their own languages. The others use English and Pashto. The browser checked 112 English, 88 Pashto and 12 Urdu bodies, unit selection after switching languages and first-section direction per language per unit. All 350 eligible multiple-choice rounds passed through local tiles in the last selected language, including a first-round retry check per eligible unit. Each of the 102 notes PDFs, 714 homework PDFs and 58 illustrations had two distinct local files with matching bytes and inventory hashes. None was delivered.

TestPilot passed in 42.65 seconds (browser case 31.2 seconds). Seven authenticated signed revision 3 installs used a disposable learner and local test key. Last-unit bookmarks survived a cold offline restart, empty-outbox reconnect and seven signed revision 4 replacements with unchanged text. The harness required zero official definitions, events and credits. Mobile build, lint, 14 tests, integration vet and diff checks passed.

## Six-grade gap matrix

Reconciled each grade’s saved evidence against its pinned canonical unit keys and local PASS offline logs, checking unique course and unit pairs, row counts and PASS updated course sets. All 39 courses and 379 unit keys matched across the six staged runs. Only Grade 6 was rerun here. Grade 1 uses H1 identifiers and Grade 4 uses the corrected 48320e3 source. The unified tracked snapshot alone still lacks ten Grade 4 units.

| Grade | Courses | Unit IDs | Local rounds passed | Remaining grade-specific gaps |
| --- | ---: | ---: | ---: | --- |
| 1 | 6 | 63 | 0 | English projections only. Map 188 sections to 166 source lessons, verify language coverage and obtain safe activity configurations. |
| 2 | 6 | 60 | 172 | 98 require illustrations, 91 specialized, 10 selection limits, 49 religious holds. |
| 3 | 6 | 65 | 378 | 77 religious holds. Ordered tiles do not establish gesture equivalence. |
| 4 | 7 | 72 | 399 | 105 religious holds, three Arabic fields excluded, map clearance pending. Includes 14 program rounds. |
| 5 | 7 | 61 | 350 | 77 religious holds, two Arabic fields excluded. |
| 6 | 7 | 58 | 350 | 56 religious holds, three Arabic fields excluded. |
| Total | 39 | 379 | 1,649 | 563 held or unsupported rounds in Grades 2–6. Grade 1 activities uncounted. |

Across grades, separate resource integrity from delivery. PDFs, illustrations and recorded narration require admission and rights checks. Activity state remains transient. Official assessment, progression, credit and nonempty submission sync are outside these reader tests. Preserve H1 and independent educational, religious, language, media and native-device gates. No release approval. Stop here pending stage selection. The first coverage question is Grade 1 lesson and language mapping.

## Grade 6 reproduction

From ema-int, preserve output/local/int/projection-23 and unset other reader batch variables. The verified audit directory was g6-exeG6r.

```sh
export EMA_G6_ASSETS="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/unified-classroom && pwd)"
export EMA_G6_REVIEW="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/grade6-acceptance && pwd)"
umask 077
dest=$(mktemp -d "$PWD/output/local/int/g6-XXXXXX")
python3 -B mobile/tools/g6.py "$dest" "$EMA_G6_ASSETS"
bash backend/integration/verify.sh >output/local/int/g6-run.log 2>&1
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test >../output/local/int/g6-unit.log 2>&1)
(cd backend && go vet ./integration)
git diff --check
```

Earlier checkpoint instructions below are historical.

# Stage 3 · Grade 5 private reader checkpoint

Integration baseline 5effaa2. The seven Grade 5 curriculum files and Stream B inventory at 1491217e481a1239138780c8d6b1340ea762a627 match the Grade 5 branch at 2ad7356. All 61 preserved projections matched canonical order, identifiers, labels and supported text. The converter also checks the inventory’s source hashes, public activity configuration and resource metadata. See [per-unit results and unsigned comparison hashes](grade5-reader-evidence.json).

| Course | Units | Lessons | Local rounds passed | PDFs compared |
| --- | ---: | ---: | ---: | ---: |
| Computer Science | 5 | 10 | 35 | 80 |
| English | 8 | 17 | 56 | 64 |
| Islamiyat | 11 | 22 | 0 of 77, held for review | 176 |
| Mathematics | 11 | 23 | 77 | 176 |
| Pakistan Studies | 9 | 18 | 63 | 144 |
| Science | 10 | 21 | 70 | 160 |
| Urdu | 7 | 14 | 49 | 56 |

The 125 lessons cover 111 English, 94 Pashto and 14 Urdu bodies. English and Urdu courses each use their own language. The other five use English and Pashto. Two Arabic fields in appendix-hadith-and-practice were hash checked and excluded. The browser checks the selected unit immediately after language selection, every supported lesson body and the first section’s direction per language per unit. All 350 eligible multiple-choice rounds use local tiles in the last selected language, with a retry check on the first round of each eligible unit. Game state is transient.

The unified classroom and independent Grade 5 acceptance copies matched the inventory for 107 notes PDFs, 749 homework PDFs and 61 illustrations. No standalone files or recorded narration were delivered. H1 remains in force. Religious practice, official assessments, unlocks and credit remain excluded. No independent educational, language, religious, media rights, native-device or release approvals are implied.

TestPilot passed in 45.39 seconds (browser case 32.0 seconds). All 61 unit logs matched the audit. The isolated authenticated learner installed seven signed revision 3 packages using local test keys. Last-unit bookmarks survived a cold offline restart, reconnect with an empty outbox and seven signed revision 4 replacements with unchanged text. The harness required zero official practice definitions, events and credits. This leaves official assessment sync untested in this batch. Mobile build, lint, 14 tests, Go integration vet and diff checks passed.

Cumulative private reading evidence covers 32 courses and 321 units. Stop at Grade 5 pending next stage selection. Prior evidence follows unchanged.

## Reproduction

From ema-int with projection-23 preserved under output/local/int and other reader batch variables unset, run the following commands. The verified audit directory was g5-LUr7yW.

```sh
export EMA_G5_ASSETS="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/unified-classroom && pwd)"
export EMA_G5_REVIEW="$(cd ../../grade-5-v2/Education-Made-Assessable/output/local/grade5-acceptance && pwd)"
umask 077
dest=$(mktemp -d "$PWD/output/local/int/g5-XXXXXX")
python3 -B mobile/tools/g5.py "$dest" "$EMA_G5_ASSETS"
bash backend/integration/verify.sh >output/local/int/g5-run.log 2>&1
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test >../output/local/int/g5-unit.log 2>&1)
(cd backend && go vet ./integration)
git diff --check
```

# Stage 3 · Grade 4 private reader checkpoint

Baseline e4749e0. The unified snapshot at 1491217 had 62 Grade 4 units. Grade 4 source 48320e3d8f7f00ecdbc53f72da8b4783d4c1806d supplied nine missing Islamiyat units and one Pakistan Studies unit. All 62 existing projections matched. Only the two affected books needed repair in private scratch storage. The converter checks canonical order, IDs, labels, supported lesson text and SHA-256. See [per-unit results and unsigned comparison hashes](grade4-reader-evidence.json).

| Course | Units | Lessons | Local rounds passed | PDFs compared |
| --- | ---: | ---: | ---: | ---: |
| Computer Science | 4 | 12 | 14 tile and 14 program | 64 |
| English | 9 | 27 | 63 | 72 |
| Islamiyat | 15 | 43 | 0 of 105, held for review | 240 |
| Mathematics | 10 | 31 | 70 | 160 |
| Pakistan Studies | 11 | 36 | 77 | 176 |
| Science | 10 | 30 | 70 | 160 |
| Urdu | 13 | 39 | 91 | 104 |

English and Urdu courses use their own language. The other five use English and Pashto. Offline checks cover 179 English, 152 Pashto and 39 Urdu lesson bodies, with direction on each unit’s first section per language. Three Arabic fields remain excluded. Activities use the last selected language. Tile tests exercise first-round retry and every correct sequence through buttons. Robot tests check goal and reset. Activity progress is transient. Gesture equivalence remains unverified.

The first run failed in Pakistan Studies after a language switch remounted the reader before its bookmark write completed. Moving the language key to the article preserves unit selection while resetting localized activity state.

Independent copies matched byte-for-byte for 122 notes PDFs, 854 homework PDFs and 72 illustrations. These files and recorded narration remain outside the packages. Retain H1 and all educational, religious, language, media and rights reviews including map clearance. Computing remains limited to the existing 4P.02 and 4P.03 scope. No native-device or release approval.

TestPilot passed in 53.63 seconds (browser case 41.3 seconds). All 72 unit log entries and 14 robot results matched the audit. Seven signed revision 3 installs used a disposable authenticated learner and local test key. Last-unit bookmarks survived cold offline restart, reconnect with an empty outbox and seven signed revision 4 updates with unchanged text. Zero official definitions, events or credit. No official assessment sync or unlocks. Mobile build, lint, 14 tests, integration vet and diff checks passed. Logs remain under output/local/int. Cumulative private reading evidence now covers 25 courses and 260 units. Stop here pending selection of the next grade. Earlier reports below retain their original scope.

## Reproduction

Run from ema-int with preserved output/local/int/projection-23 and other grade variables unset. Use a fresh audit directory on repeat runs.

```sh
export EMA_G4_ASSETS="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/unified-classroom && pwd)"
export EMA_G4_REVIEW="$(cd ../../grade-4-v2/Education-Made-Assessable/output/local/grade4-accelerated-qa && pwd)"
umask 077
mkdir output/local/int/g4-audit
python3 -B mobile/tools/g4.py output/local/int/g4-audit "$EMA_G4_ASSETS"
bash backend/integration/verify.sh >output/local/int/g4-run.log 2>&1
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test >../output/local/int/g4-unit.log 2>&1)
(cd backend && go vet ./integration)
git diff --check
```

# Stage 3 · Grade 3 private reading checkpoint

Stop at Grade 3 pending stage selection. Integration baseline b6b394b. Pinned public curriculum 1491217e481a1239138780c8d6b1340ea762a627. The [unit evidence and file hashes](grade3-reader-evidence.json) contain comparison metadata only. Treat the manifest as unsigned and unapproved for distribution.

| Course | Units | Lessons | Languages | Local rounds | PDF comparisons |
| --- | ---: | ---: | --- | ---: | ---: |
| English | 12 | 36 | English | 84 | 96 |
| Islamiyat | 11 | 25 | English, Pashto | 0 | 176 |
| Mathematics | 12 | 35 | English, Pashto | 84 | 192 |
| Pakistan Studies | 8 | 17 | English, Pashto | 56 | 128 |
| Science | 12 | 24 | English, Pashto | 84 | 192 |
| Urdu | 10 | 29 | Urdu | 70 | 80 |

The converter compares each canonical position, slug, label, page ID, localized body and hash against the preserved projection-23 candidate. Independent Grade 3 review and unified classroom copies matched byte-for-byte across 108 notes PDFs, 756 homework PDFs and 65 illustrations. No standalone files were delivered. The signed reader contains text and bounded public activity configurations only. No recorded narration, official assessments, confidential marking material or approval claims.

The private browser test checks 137 English, 101 Pashto and 29 Urdu bodies offline, with direction checked on the first section per unit per language. Activities use the last selected language for each unit. Single-choice games use one tile. Sequences and drag-and-drop tasks use ordered button selection. Where the public source lacks an explanation the player repeats the successful label sequence. No equivalence claim for physical gestures. The test checks retry feedback on the first round of each eligible unit and correct feedback for every mapped round. Game state is transient. All 77 religious practice rounds remain held. Reading tests cannot establish religious, linguistic, educational or distribution approval.

The authenticated harness uses a disposable learner and local ephemeral signing key. It checks all six signed revision 3 installs, offline bookmarks after a cold browser restart, reconnection with an empty outbox and six signed revision 4 replacements with unchanged text. It requires zero objective practice definitions, events and credits. Official progression and assessment synchronization are outside this batch. H1 remains unchanged.

All 65 units and 378 mapped rounds passed. Grade 3 TestPilot passed in 71.40 seconds, Chrome in 58.1 seconds. All six updates passed. Mobile build, lint, 14 tests and Go integration vet passed. The shared converter reproduced the saved Grade 2 public practice mappings without changing the earlier evidence. Local logs are output/local/int/g3-run.log and g3-unit.log.

## Reproduction

From ema-int, use absolute read-only resource roots with the preserved projection-23 folder under output/local/int. Leave other batch variables unset.

```sh
export EMA_G3_ASSETS="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/unified-classroom && pwd)"
export EMA_G3_REVIEW="$(cd ../../grade-3-v2/Education-Made-Assessable/output/local/grade3-review && pwd)"
python3 -B mobile/tools/g3.py "$(mktemp -d "$PWD/output/local/int/g3-XXXXXX")" "$EMA_G3_ASSETS"
bash backend/integration/verify.sh
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test)
(cd backend && go vet ./integration)
```

On selection of Grade 4 only, reconcile the seven courses and 72 canonical units before signing fixtures. The preserved 62-unit projection is short nine Islamiyat units and one Pakistan Studies unit. Keep the existing Grade 1 and Grade 2 evidence below.

---

# Stage 3 · Grade 2 private reading checkpoint

Stop after this batch. Integration baseline 889cb68. Stream A source 1491217e481a1239138780c8d6b1340ea762a627. The [per-unit resource manifest and evidence](grade2-reader-evidence.json) records relative paths, SHA-256, sizes, supported languages, local activity counts and exclusions. It contains no learner data, solutions or assessment definitions. It is unsigned comparison evidence only.

| Course | Units | Lessons | Tested languages | Local practice passed | PDF comparisons |
| --- | ---: | ---: | --- | ---: | ---: |
| Mathematics | 13 | 38 | English, Pashto | 0 | 208 |
| English | 12 | 24 | English | 84 | 96 |
| Science | 10 | 30 | English, Pashto | 0 | 160 |
| Urdu | 10 | 20 | Urdu | 61 | 80 |
| Islamiyat | 7 | 14 | English, Pashto | 0 | 112 |
| Pakistan Studies | 8 | 16 | English, Pashto | 27 | 128 |

The pinned public sources matched all 60 canonical positions, unit IDs, lesson IDs, labels, projected texts and source hashes in projection-23. Chrome compared 122 English, 98 Pashto and 20 Urdu lesson bodies offline and checked direction on the first section per unit and language. Two Arabic fields were excluded pending qualified review. No language, religious or educational sign-off is inferred.

Six authenticated downloads used local ephemeral signatures. Bookmarks survived a cold offline browser restart. Reconnection synced an empty objective outbox and installed six signed revision 4 replacements retaining the same material and bookmarks. No practice definition, submission or credit rows were created in isolated MySQL. No official exams, grading, progression or narration files were attached. Native devices, audio quality and distribution rights remain untested.

172 public activity rounds across 26 units used the bounded tile player with correct submissions and a wrong first attempt per participating unit. Feedback and selections are local and transient. These are ordered selection adaptations, without claims of gesture equivalence. Exclusions among 420 rounds comprise 91 specialized mathematics rounds, 70 science and 28 Pakistan Studies rounds requiring illustrations, 9 Urdu and 1 Pakistan Studies rounds exceeding current limits, and 49 Islamiyat rounds held for review. Keep limits intact. The 98 notes, 686 homework PDFs and 60 illustrations matched byte-for-byte between Grade 2 review and unified asset directories. No PDF or SVG delivery, rendering review or publication authorization is implied.

## Reproduction

Use the existing preserved projection-23 candidates, Grade 2 review resource directory and unified resource directory in read-only mode. Set EMA_G2_REVIEW and EMA_G2_ASSETS to the respective absolute paths above their resources directories. Run sequentially from ema-int with EMA_H1_ASSETS unset for Grade 2.

```sh
python3 -B mobile/tools/g2.py "$(mktemp -d "$PWD/output/local/int/g2-XXXXXX")" "$EMA_G2_ASSETS"
EMA_G2_ASSETS="${EMA_G2_ASSETS:?}" EMA_G2_REVIEW="${EMA_G2_REVIEW:?}" bash backend/integration/verify.sh
(cd mobile && node_modules/.bin/oxlint src tests integration && npm test)
(cd backend && go vet ./integration)
(root="${EMA_G2_ASSETS:?}" && unset EMA_G2_ASSETS && EMA_H1_ASSETS="$root" bash backend/integration/verify.sh)
```

For the last command use the same unified root as Grade 2. Grade 2 TestPilot passed in 32.64 s, Chrome in 25.3 s. All 14 mobile tests, lint, TypeScript build, Go integration vet and Grade 1 regression passed. Grade 1 TestPilot took 13.43 s. Logs are output/local/int/g2-run.log, g2-unit.log and g2-h1-regression.log.

Next on selection only, reconcile the six Grade 3 courses and 65 units against Stream A metadata and independently compare private resource copies before signing any test fixtures. The Grade 4 deficit of nine Islamiyat units and one Pakistan Studies unit remains deferred. Historical notes follow.

---

# Stage 3 · Grade 1 private H1 reader gate

Stop here. Resume only on selection of the next batch. Base 698a608, Stream A handoff 1491217e481a1239138780c8d6b1340ea762a627. [Unit evidence](grade1-h1-evidence.json). Prior stage notes below are historical.

| Subject | Offline units passed | English projection sections | Local PDF hashes | Updated |
| --- | ---: | ---: | ---: | --- |
| English | 12 | 36 | 192 | yes |
| Islamiyat | 10 | 20 | 160 | yes |
| Mathematics | 13 | 66 | 208 | yes |
| Pakistan Studies | 8 | 16 | 128 | yes |
| Science | 8 | 23 | 128 | yes |
| Urdu | 12 | 27 | 192 | yes |

All six private reading fixtures passed enrollment, signed revision 3 download, offline text comparison, last-unit bookmark recovery after Chrome restart, reconnect with empty outbox and signed revision 4 replacement. Revision 4 exercises re-signing and revision handling with the same text. Zero practice definitions, events and credits in disposable MySQL. No assessment navigation, recorded audio or form controls in the reader. The authenticated pilot ran in 17.46 seconds after interrupting an initial stalled run and switching to role-based selectors. Mobile build, 13 tests, lint and integration vet passed.

Only the existing pinned reading projections were signed locally. Legacy English and Mathematics IDs were mapped by position and checked against the canonical IDs. The 188 sections do not establish coverage of all 166 V2 lessons. Urdu-course English text was tested, not Urdu-language delivery. The 1,008 PDFs and 63 illustrations matched exact handoff hashes and lengths locally. They were not packaged or visually reviewed. Activity identifiers alone cannot establish approved configurations. All six official entry points remain held. No draft access, attempt capability, practice credit, new progression, language or media approvals. The prior independent mathematics practice fixture was not used.

The deferred patch remains unapplied. Its 39 preserved candidates contain 369 units against 379 in the unified inventory. Grade 4 Islamiyat has 6 of 15 and Pakistan Studies 10 of 11. Other course unit counts agree. Later grades have no new browser evidence. Next selected batch should reconcile the six Grade 2 courses and 60 canonical unit IDs against a safe handoff, then verify signed reading first and separately review activity eligibility. Rebuild the stale Grade 4 projections only at their own gate.

Reproduce in ema-int with the preserved private projection-23 directory under output/local/int. Verify input digests against mobile/tools/h1-inputs.json. If missing, recover those exact safe projections from the private archive before testing. Keep the grade worktree read-only. Logs are output/local/int/h1.log and h1-unit.log.

```sh
asset_root="$(cd ../../grade-6-v2/Education-Made-Assessable/output/local/unified-classroom && pwd)" && EMA_H1_ASSETS="$asset_root" bash backend/integration/verify.sh
(cd mobile && node_modules/.bin/oxlint src integration && npm test)
(cd backend && go vet ./integration)
```

---

# Stage 1 closed · Stream B plus Stream C

Stop here pending the next stage selection. Combined merge 21198e71a095ef36e1ba98c89994c452b4c03b5d joins integration 10a3d42 and Stream C d9a9083. The only conflict was publishing documentation. Kept Stream C's document admission rules. Backend commands and internal V3 match the closure exactly. No new migration or API change required.

- `EMA_PDF_PYTHON="$PWD/output/local/int/pdf21/bin/python" bash backend/integration/verify.sh` passed TestPilot in 103.03 s. See output/local/int/combined23.log. Isolated Chrome profiles, loopback TLS and socket-only ema_v3_backend_test. The 13-unit reference verified 105 activities, bilingual downloads, offline restarts, lost enrollment and refresh recovery, dropped sync receipt and duplicate retry. The SQL assertions found 27 events, 26 correctly graded submissions and 26 distinct credits. Corrupt update rejected, signed revision 2 installed, second profile reconciled, reader revision 3 retained history and expiry hid content.
- `GOMAXPROCS=2 backend/internal/v3/verify.sh` passed Go tests, vet, isolated MySQL and race checks. See output/local/int/backend23.log. 19 named passes including TestCountingHold, TestRecoveryAfterRestart, TestCredentialDeadlineAfterWait and TestReviewedDocuments. Optional TestReconnectLoad skipped in this run.

No backend incompatibility found. The V2 counting hold remains active. No approval of classroom materials, recording distribution, physical-device behavior or release is implied. No grade-specific environment changed. Before any future expansion, obtain stage selection. Deferred converter work for 74fa0cd is preserved locally in output/local/int/deferred-reading23.7UIMLp with generated candidates under output/local/int/projection-23. The patch passes git apply --check and is excluded from this merge. Recheck before applying in a later stage. No expanded-course acceptance is claimed.

---

# Stream B continuation · 21 December 2026

Use the registered ema-int checkout on integration/ema-v3. Start with git status -sb and git log -5 --oneline. Remote and local began at b375fb3. Stream C was at 90e8752. The interrupted 17 December reference implementation and passing parity17c.log were recovered. cdd68af checkpoints the signed reference, resource policy, games and browser journey. 801fd74 adds local review, rights expiry, credit replay evidence and storage regressions. No preview listener was identified on the integration ports at recovery. Keep any existing demos and classroom services independent.

**Stay at Grade 1 Mathematics.** See the [matrix](offline-functional-coverage-matrix.md). The next evidence needed is a per-track rights decision from the owner and media team. Obtain script hashes for the exact bilingual release, independently approved canonical WAVs, a digest allowlist and a rights window. Verify playback, restart, withdrawal and expiry with these assets. Keep classroom-only tracks out. Request Stream A review of game fidelity, labels, public practice and PDFs. Request Stream C review of the ReviewedFiles admission policy and any future local-review transport. No objective API changes were needed. Do not expand on the strength of a tone test.

## Reproduction

Use existing Node 24, Go, Chrome and MySQL tools. Keep generated material under output/local/int. The existing Python environment contains pypdf 6.21.4. Create it only when missing. Use the pinned Grade 4 object already in the repository. The existing candidate directory contains the earlier reading fixtures. On a fresh checkout create those with python3 -B mobile/tools/convert.py 1 before running the catalog check.

```sh
umask 077
mkdir -p output/local/int
if [ ! -x output/local/int/pdf21/bin/python ]; then
  python3 -m venv output/local/int/pdf21
  output/local/int/pdf21/bin/python -m pip install pypdf==6.21.4
fi
ref=$(mktemp -d "$PWD/output/local/int/reference-XXXXXX")
output/local/int/pdf21/bin/python -B mobile/tools/reference.py "$ref"
python3 -B mobile/tools/coverage.py 3 "$ref" >output/local/int/recheck21.json
cmp docs/architecture/offline-functional-coverage.json output/local/int/recheck21.json
(cd mobile && npm test && node_modules/.bin/oxlint src tests integration && node_modules/.bin/tsx tools/check-candidates.mjs)
(cd mobile && EMA_BENCH_REFERENCE="$ref" node --experimental-strip-types tools/profile-bench.mjs)
(cd frontend && npm test && npm run lint && npm run build)
(cd backend && go test ./... && go vet ./... && go test -race ./internal/v3/...)
GOMAXPROCS=2 backend/internal/v3/verify.sh
EMA_PDF_PYTHON="$PWD/output/local/int/pdf21/bin/python" bash backend/integration/verify.sh
(cd mobile && node_modules/.bin/playwright test tests/offline.spec.js)
```

The integration script checks the instance marker and datadir, uses socket-only ema_v3_backend_test and starts loopback TLS on 8493. The mobile production build uses an ephemeral pilot pin. Never distribute it. The anonymous test uses 5393. Keep 5293 independent. The Go harness removes its temporary projection. Preserve the separate benchmark directory and local logs. This session used the available local pypdf 6.x wheel and confirmed the resolved version above.

Local evidence under output/local/int includes frontend21.log, go21.log, backend21.log, test-final21.log, catalog21.log, demo21.log, initial21.log, ts-error21.log, run21.log, base21.log, bench21.log and real21.log. The first expanded run had 26 events. A TypeScript guard error during the expiry change was fixed by checking the installed release before rendering its files. The final 27-event run supersedes both. Runtime credentials, test keys, browser profiles, PDFs and logs stay outside Git.

The standalone optional load run used the freshly created backend verification directory, restarted with networking disabled and its datadir checked. From backend the command was `EMA_V3_DIR=v3.Ha6MuI GOMAXPROCS=2 EMA_V3_TEST=1 EMA_V3_LOAD=1 EMA_V3_EXTENDED=1 go test -count=1 -v -run '^TestReconnectLoad$' ./internal/v3`. The temporary instance was shut down afterwards. See load21.log. For a fresh isolated rerun use `EMA_V3_LOAD=1 EMA_V3_EXTENDED=1 GOMAXPROCS=2 backend/internal/v3/verify.sh` from the repository root.
