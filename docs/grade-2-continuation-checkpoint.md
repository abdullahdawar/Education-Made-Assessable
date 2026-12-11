# Grade 2 continuation checkpoint

Development branch `feature/complete-grade-2-v2` starts from `f1a2795997ac2f17d734da0f43b1a1bb8a693651`. The canonical `EMA.code-workspace` includes this worktree, the Grade 1 application and the separate Narration Lab. Grade 2 uses review profile `grade2-review`, frontend 5196 and API 8196. Its JSON, PDFs, private assessments and queue are in this worktree’s ignored `output/local/grade2-*` directories. Existing Grade 1 processes and storage remain in their original worktree.

## Implemented curriculum coverage

| Subject and unit | Lesson | Objective and reference | Grade 1 prerequisite | Game and rounds | Homework | Assessment | Narration |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Mathematics · Tens and ones | Bundles and loose pieces | Explain place value and represent two-digit numbers with bundles and loose pieces. Cambridge 0096 2Np.01–02. | Build a group of ten and count individual items. | Place Value Workshop, build a model and add a ten. | Build and label, compare digit values. | Unit slots 1–3 combine numeric and teacher-marked reasoning. | English and Pashto candidates. |
| Mathematics · Tens and ones | Zero keeps a place | Explain what a zero in the ones place means. Cambridge 0096 2Np.01. | Read and represent zero. | Build a multiple of ten with an empty ones column. | Show seventy and explain the zero. | Unit slots 2 and 3 include number and place-value evidence. | English and Pashto candidates. |
| Mathematics · Tens and ones | Trade without changing the total | Regroup ten ones into a ten and explain conservation. Cambridge 0096 2Np.02. | Count equal sets and compare totals. | Trade loose pieces in two different configurations. Seven rounds across the unit. | Model a trade and find equivalent representations. | Unit slots 2 and 3 include regrouping evidence. | English and Pashto candidates. |

The initial unit contains three bilingual topics, one original diagram, one interactive manipulatives game, two lecture PDFs, seven distinct homework worksheets in each presentation, three private digital assessments and six source-hashed narration candidates. Pashto narration candidates require normalization review. The reader can add or remove blocks, exchange ten ones, check a construction, ask for a hint, reset and replay. The game has no influence on progression.

## Source verification and outstanding curriculum

- Mathematics objectives above come from the Stage 2 0096 framework, place value section. Complete the rest of the Stage 2 objective crosswalk before setting course totals or writing cumulative exams. [Cambridge Mathematics programme](https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-primary/curriculum/mathematics/) · [Cambridge-issued framework, hosted copy](https://anancambridge.com/cam/Primary/0096%20Primary%20Mathematics%20Curriculum%20Framework%202020_tcm142-592530%20%281%29.pdf#page=24)
- English and Science use programmes 0058 and 0097. Verify each Stage 2 objective against the framework before publishing alignments. [Cambridge Primary curriculum](https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-primary/curriculum/) · [Cambridge framework access information](https://help.cambridgeinternational.org/hc/en-gb/articles/360000048198-What-are-the-Cambridge-Primary-curriculum-frameworks)
- Urdu and Islamiyat need the individual Grade II objectives and confirmation of the applicable provincial edition. [NCC Urdu guidelines](https://ncc.gov.pk/Detail/NjIxZDc5ZjMtMmY2Yi00ZmJkLTk5MDctNTUyMzgwNmZhMTNk) · [NCC Islamiyat guidelines](https://ncc.gov.pk/Detail/ZmFmNTZhMDEtNjBjYy00ZmIyLThhYTctMTg5YmMzNWRkNjkz) · [PECTAA implementation listing](https://pectaa.edu.pk/curriculum-compliance/)
- EMA’s Pakistan Studies course will map to the Grade 2 social-studies and citizenship portion of General Knowledge. Confirm applicability of the new World Around Us framework against the chosen provincial adoption before locking the matrix. [NCC General Knowledge Grade 2](https://ncc.gov.pk/Detail/MmFkODE1ZjEtMTMxYi00N2U1LWJlYjQtMTA0ZWQxYzVmMzRi) · [NCC World Around Us framework](https://ncc.gov.pk/SiteImage/Misc/files/WAU%20Grade%20%28I-III%29.pdf)

Five subjects need authored units and the initial Mathematics unit does not complete its course. No cumulative exams or Grade 2 audio have been generated. Remaining work includes the full coverage matrix, additional units and games, educator and language review, 12 cumulative exams, and full-course progression and audio acceptance. Urdu presentation and right-to-left teaching resources need explicit implementation and testing with the existing bilingual content and assessment contracts.

## Continue locally

The builder needs this worktree’s private `output/local/grade2-private/mathematics.json`. Preserve it outside Git. It stops if a unit has no private assessments.

```sh
python3 curriculum/tools/build-grade-2-review.py \
  --playwright "$PWD/../Education-Made-Assessable-platform-v2/output/local/browser-tools" \
  --chrome '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
work="$PWD/output/local/grade2-review"
EMA_DEV_PROFILE=grade2-review EMA_WEB_PORT=5196 EMA_API_PORT=8196 \
  EMA_ASSETS="$work" EMA_BUNDLE="$work/import.json" bash scripts/dev.sh start
```

Use the [Grade 2 classroom](http://127.0.0.1:5196/grades/2) and [Mathematics](http://127.0.0.1:5196/courses/9). Do not run a second OmniVoice batch while the Grade 1 renderer is active.

## First-unit validation

The isolated Go import accepted the unit. Go tests and vet, frontend tests, lint and the production build passed. Chromium at 390px and 1440px completed all seven rounds, tested retry and hint feedback, verified replay, checked Pashto RTL and downloaded both note PDFs. The test also checked seven homework links in each language and verified that all three assessment payloads exclude private answer and rubric fields. All 16 PDFs contained extractable text on 17 pages. The representative rendered notes preserved the original place-value diagram. A second published unit is needed to exercise the complete Grade 2 unlocking path.

## Mathematics expansion checkpoint

The [Stage 2 Mathematics coverage matrix](grade-2-mathematics-coverage.md) assigns all 48 content objectives to 13 EMA units and maps all eight Thinking and Working Mathematically characteristics. The framework does not prescribe a fixed number of units. Source objective meanings are paraphrased, with exact wording available in the linked framework. Five objective codes, 2Np.01–05, now have authored and tested materials. The [other-subject preparation notes](grade-2-subject-preparation.md) record source leads, proposed clusters and game designs without asserting complete crosswalks.

| Scope | Implemented |
| --- | --- |
| Mathematics units | 2 of 13 |
| Bilingual topics | 6 |
| Illustrations | 2 |
| Interactive games | 2, seven configurations each |
| Lecture note PDFs | 4 |
| Homework PDFs | 28, fourteen per language |
| Unit assessments | 6, private backend definitions |
| Cumulative Mathematics examinations | 0 of 2 |
| Narration candidates | 12 source hashes, no Grade 2 audio |

Unit 2 is [Order, position and rounding](http://127.0.0.1:5196/units/2#lessons). Its Number Trail game uses card sequencing, ordinal position and distance on a number line. The first unit’s existing PDF files and authored content were preserved. The private pack now contains both units. Use `--preserve-generated` when adding new units to an existing reviewed pack with unchanged PDFs. Omit it when replacing changed resources.

Chromium at 390px and 1440px confirmed the initial lock, protected direct text and PDF URLs, draft and abandonment behavior, and that repeating a finalized assessment does not count twice. Two distinct submissions unlock Unit 2. The third test and all games and homework are optional for the unlock. Both completed and newly unlocked units remain accessible. The browser run checked all seven Number Trail rounds, touch and keyboard operation, retry, hints, replay, RTL and the protected assessment payload. Thirty-two PDFs contain 35 extractable pages, with representative note pages inspected. Frontend tests, lint and production build passed, as did Go tests and vet.

Continue with Unit 3, Number patterns to one hundred, and implement the remaining ten units after it. The cumulative examinations and educator and language reviews remain open. Full objective-level verification for the other five subjects remains open.

## Number patterns and operations expansion

Grade 2 Mathematics now has four authored units. The existing units and their PDFs were preserved. Unit 3, [Number Patterns to One Hundred](http://127.0.0.1:5196/units/3#lessons), adds 2Nc.01–06 and 2Ni.01. Its Number Explorer supports visual dot recognition, estimates checked against the exact count, pair construction and forward and backward patterns. Unit 4, [Addition and Subtraction](http://127.0.0.1:5196/units/4#lessons), adds 2Ni.02–04. Its Part–Whole Lab builds and compares bars, reverses joining by subtraction and separates an estimate from an exact difference. Both games have seven rounds.

| Current inventory | Total |
| --- | ---: |
| Published review units | 4 of 13 |
| Stage 2 content objectives with coursework | 15 of 48 |
| Bilingual topics | 13 |
| Original diagrams | 4 |
| Games and configurations | 4 games, 28 rounds |
| Lecture note PDFs | 8 |
| Homework PDFs | 56, 28 per language |
| Private unit assessments | 12 |
| Source-hashed narration candidates | 26 |
| Cumulative examinations | 0 of 2 |

The Grade 2 isolated import accepted all four units. Browser regression exercises the seven rounds on mobile and desktop, feedback, hints, replay, touch, keyboard and Pashto RTL, and checks that Unit 3 and Unit 4 text and resources begin locked. The tests use normal final submissions to unlock each unit and verify protected assessment payloads. Frontend tests, lint, build, Go tests, vet and disposable MySQL tests passed. All 13 Pashto scripts passed the existing speech-text preflight. Native language and educator review remain pending. No Grade 2 audio was rendered.

The next unit is Arrays, Groups and Sharing. Verify its three objectives against the mapped framework before authoring arrays, two distinct division models and multiplication facts. Nine units and the two cumulative exams remain outstanding. Keep education and language approval separate from technical review.

## Arrays and money expansion

Unit 5, [Arrays, Groups and Sharing](http://127.0.0.1:5196/units/5#lessons), covers 2Ni.05–07 through equal rows, fixed group counts and fixed group sizes. The reviewed lesson examples connect repeated addition and arrays, sharing and grouping, and facts for the one, two, five and ten times tables. Unit 6, [Money](http://127.0.0.1:5196/units/6#lessons), covers 2Nm.01–02 through labelled practice denominations and comparisons between different token sets. The illustrations are original diagram tokens. Verify future denomination updates against the [State Bank of Pakistan](https://www.sbp.org.pk/our-operations/rupay-ko-pehchano).

| Current inventory | Total |
| --- | ---: |
| Mathematics units in private review | 6 of 13 |
| Stage 2 content objectives with coursework | 20 of 48 |
| Bilingual topics | 18 |
| Original diagrams | 6 |
| Games and rounds | 6 games, 42 rounds |
| Lecture PDFs | 12 |
| Homework PDFs | 84, 42 per language |
| Private digital unit assessments | 18 |
| Narration candidates | 36, all current source hashes |
| Cumulative exams | 0 of 2 |

New games passed Chromium at 390px and 1440px for all seven rounds, feedback, hints, replay, touch, keyboard and Pashto RTL. The route and resource checks enforce the initial lock and unlock using two distinct finalized assessments per preceding unit. Frontend tests, lint, build, Go tests and vet, and disposable MySQL passed. All 18 Pashto topics passed speech text preflight. No Grade 2 audio was generated. The existing units were kept in the isolated review and their already printed PDFs reused.

Continue with Unit 7 Fractions, then Units 8–13, both course examinations, and full-course acceptance. Coverage of the eight thinking characteristics across the complete course awaits educator review. The five other subject maps remain preparatory.

## Full Mathematics build

Units 7–13 now have authored lessons, original print diagrams, seven homework sheets per language, three private unit assessments, and seven functioning game configurations per unit. The new mechanics cover selecting equal shares, moving linked clock hands and navigating dates, constructing flat shapes and comparing solids, measuring and reading scales, moving and reflecting on a grid, collecting and transforming categorical data, and tallying a genuine two-outcome random simulation. Earlier unit definitions and their reviewed PDF bytes were reused.

| Full Mathematics inventory | Total |
| --- | ---: |
| Published isolated-review units | 13 |
| Distinct Cambridge content objectives mapped to coursework | 48 |
| Thinking and Working Mathematically characteristics mapped to evidence | 8 |
| Bilingual topics | 38 |
| Original illustrations | 13 |
| Games and rounds | 13 games, 91 rounds |
| Lecture PDFs | 26 |
| Homework PDFs | 182, 91 per language |
| Private unit assessments | 39 |
| Private cumulative forms | 2, with 13 teacher-marked questions each |
| Narration candidates | 76 |

The local private pack is `output/local/grade2-private/mathematics.json`, with cumulative definitions in `output/local/grade2-private/mathematics-examinations.json`. Keep both files and their backups outside Git. The review builder reads those files and includes the exams on the first unit through the existing separate exam slots. No duplicate prompts passed the collision audit. Keep the existing profile and ports. Use the existing rebuild command with `--preserve-generated` when adding resources without changing earlier source. For any revised resource remove only its outdated generated file or regenerate the reviewed pack. The private SQL import uses the Grade 2 profile only.

Technical acceptance includes 208 PDFs contributing 229 pages with extractable text, visual checks of representative new notes, 76 source hashes matched against current text, and the existing Pashto text preflight. No Grade 2 audio was generated. The [educator and Pashto review checklist](grade-2-mathematics-educator-review.md) records open approvals. Rehearse teacher scoring and time required for the long-answer examinations before classroom acceptance beyond the isolated review.

## Full-course technical acceptance

Chromium passed all 13 games at 390px and 1440px using touch and keyboard interactions, replay and RTL. The thirteen-unit API run checked twelve unlock transitions, direct protected notes, seven worksheet links per language per unit, and that assessment and exam payloads exclude answer keys and rubrics. It submitted both cumulative exams before Unit 1 tests and verified that neither counted toward progression. Frontend tests, lint, build, Go tests, vet and disposable MySQL tests passed. The continuation logs are under the ignored review directory, including `final-first-six.log` and `final-browser-complete.log`.

Run `curriculum/tools/validate-grade-2-mathematics.py output/local/grade2-review` with the existing PDF-check Python environment to validate the full inventory, source hashes and collisions. Run `frontend/tests/browser/grade2-mathematics-final.mjs` with Node and the existing `EMA_CHROME_PATH` for progression and Units 7–13. Tests respect the assessment retry window. Use the existing four browser scripts for Units 1–6. Reprint one updated unit with `--preserve-generated --reprint UNIT_SLUG`.

## Stage 2 English isolated review

| English inventory | Total |
| --- | ---: |
| Published units and Stage 2 objectives mapped | 12 units, 99 codes |
| English lesson topics and original diagrams | 24 topics, 12 diagrams |
| Games and playable rounds | 12 games, 84 rounds |
| Downloadable PDFs | 12 lecture notes, 84 homework worksheets |
| Private digital assessments | 36 unit forms |
| Private cumulative examinations | 2 forms, 12 teacher-marked questions and 48 possible marks each |
| English narration candidates | 24 current hashes, zero generated recordings |

See the [English coverage matrix](grade-2-english-coverage.md) and [educator review checklist](grade-2-english-educator-review.md). Hold educational approval pending the classroom pilot, oral review and rubric calibration. The games use the existing accessible tile interaction, with word construction, sequencing, classification by pairing, and drag-enabled repair. Subjective answers are recorded for teacher review. The English lessons, print resources, assessment prompts and narration candidates use English. The application retains its Pashto interface.

The isolated Grade 2 classroom uses [English](http://127.0.0.1:5196/courses/7) and [Mathematics](http://127.0.0.1:5196/courses/9). Keep English assessment definitions in ignored `output/local/grade2-private/english.json` and `output/local/grade2-private/english-examinations.json`. An isolated import requires both local assessment packs. Run the shared review builder with `--preserve-generated` so existing Mathematics PDFs are reused. Before importing new materials, record the current Mathematics units and resource SHA-256 values in the ignored `mathematics-before-english.json` baseline. Run `curriculum/tools/validate-grade-2-english.py output/local/grade2-review` with the PDF-check Python environment. Run `frontend/tests/browser/grade2-english.mjs` against port 5196 with the existing Chrome and Playwright settings. It uses an isolated review learner.

Mathematics retains 13 units and games, 208 byte-identical PDFs, 41 unchanged assessment definitions and 76 narration candidates. English used the existing progression service and separate exam slots. Grade 1’s saved Dec 9 checkpoint records 79 validated and imported recordings and 15 held Islamiyat passages. Grade 1 services were offline when checked after host restart, and this work left that environment untouched.

For the next Grade 2 milestone, start from the verified Science entries in [subject preparation](grade-2-subject-preparation.md). Verify Stage 2 science knowledge, enquiry and context codes against the 0097 framework before creating the coverage map and first observation-based unit. No Science coursework was added in the English milestone.

English acceptance passed frontend tests (30), lint, build, Go tests and vet, and import into both the isolated review database and a disposable database. Chromium passed all 84 rounds at 390px with touch and 1440px with keyboard, with mouse controls also checked. All 11 transitions required two distinct finalized unit submissions. Repeat submissions, abandoned attempts and both cumulative exams left the next unit locked. Direct locked note links returned 403. The 96 PDFs yielded 96 extractable pages, and representative notes and worksheets passed visual checks. The English classroom reports an empty narration inventory and retains the reading path. Use the [approved Kokoro configuration](narration-integration-report.md) for future Bella and Adam renders.

## Stage 2 Science · full map and first unit

The [Science coverage matrix](grade-2-science-coverage.md) maps all 44 verified Cambridge 0097 Stage 2 objectives to ten EMA units. [Unit 1 Animal Features](http://127.0.0.1:5196/units/26) is available under [Grade 2 Science](http://127.0.0.1:5196/courses/11). It covers eight objectives through three bilingual topics, a numbered hen and carp diagram, a supervised picture-card investigation and one seven-round evidence game. It includes two lecture-note PDFs, seven worksheets per language, three private forms with two teacher-marked questions each, and six current narration candidates. No Grade 2 Science recordings were generated.

All 16 PDFs had extractable text. Both lecture notes and representative worksheets passed visual inspection. Browser checks passed seven rounds at 390px in Pashto RTL with touch and at 1440px in English with keyboard and mouse drag. PDF delivery, abandonment and repeat-assessment counts, two distinct submissions, answer privacy and pending marks passed. Frontend tests, lint, build, Go tests, vet and isolated and disposable imports passed. A Science unit-to-unit unlock check requires a published second unit. The [Science educator review](grade-2-science-educator-review.md) records open approvals.

The ignored `output/local/grade2-review/before-science.json` baseline records the prior Grade 2 assets, definitions and queue. Running `curriculum/tools/validate-grade-2-science.py output/local/grade2-review` with the PDF-check Python verifies the 304 existing PDFs, 79 existing forms, 25 games and 100 narration entries. Keep the private Science pack at `output/local/grade2-private/science.json`. Rebuild with `--preserve-generated` and import into `grade2-review` only. Run `frontend/tests/browser/grade2-science-first.mjs` with the existing Playwright and Chrome settings. Continue with Unit 2, Teeth and Healthy Habits. The matrix reserves Units 2–10 and both cumulative exams for later implementation.

## Stage 2 Science · complete course

The isolated [Grade 2 Science classroom](http://127.0.0.1:5196/courses/11) publishes all ten units. The first transition, [Animal Features](http://127.0.0.1:5196/units/26) to [Teeth and Healthy Habits](http://127.0.0.1:5196/units/27), passed separately before the later units were imported. Unit 1 authored content and its printed PDFs were retained.

| Science review inventory | Count |
| --- | ---: |
| Units, objectives, bilingual topics and illustrations | 10 units, 44 objectives, 30 topics, 10 illustrations |
| Games and configurations | 10 games, 70 rounds |
| PDFs | 20 lecture notes, 140 homework worksheets |
| Private assessments | 30 unit forms, 2 cumulative exams with 12 teacher-reviewed prompts each |
| Narration | 60 current source hashes, zero generated tracks |

All nine transitions passed with two distinct finalized submissions. Repeat and abandoned attempts and both exams did not unlock the next unit. Protected note URLs returned 403 before unlocking. All seventy game configurations passed at 390px in Pashto RTL with touch and at 1440px in English with keyboard and mouse drag. All 160 PDFs yielded text; representative English and Pashto notes and worksheets were visually inspected. Frontend tests, lint, TypeScript production build, Go tests, vet, disposable MySQL and the 35-unit isolated import passed. The before-Science baseline still matches 25 English and Mathematics units, 304 PDF files, 79 forms, 25 games and 100 narration candidates.

Run `frontend/tests/browser/grade2-science-final.mjs` for full-course browser acceptance and `curriculum/tools/validate-grade-2-science.py output/local/grade2-review` for content verification. Both private files, `output/local/grade2-private/science.json` and `output/local/grade2-private/science-examinations.json`, stay outside Git. The full builder uses the existing isolated Grade 2 profile and `--preserve-generated`. Educational, Pashto and practical review remains open. Grade 2 narration generation remains unscheduled.

## Grade 2 Urdu · complete isolated review

[Grade 2 Urdu](http://127.0.0.1:5196/courses/12) uses the Punjab-listed 2020 Single National Curriculum Grade II baseline. The [coverage matrix](grade-2-urdu-coverage.md) maps 85 numbered outcomes to ten units. The [technical report](grade-2-urdu-technical-acceptance.md) records 20 Urdu topics, 10 diagrams, 70 game rounds, 80 Urdu PDFs, 30 private unit forms, two cumulative forms and 20 source hashes held for voice review. The [educator checklist](grade-2-urdu-educator-review.md) covers language, writing, fluency, oral work and rights.

The existing 35 Mathematics, English and Science units, 35 games, 464 PDFs, 111 forms and 160 narration candidates match their original baseline. Keep Urdu form definitions outside Git under `output/local/grade2-private` and use the isolated Grade 2 review profile. Urdu audio generation remains on hold pending voice review and rights clearance.

## Grade 2 Islamiyat · isolated review

[Grade 2 Islamiyat](http://127.0.0.1:5196/courses/8) follows the Punjab-listed SNC 2020 Grade II outcome tables. The [coverage matrix](grade-2-islamiyat-coverage.md) maps 39 outcomes into seven units. The local course includes 14 bilingual lesson topics, seven original diagrams, seven card activities with 49 rounds, 14 notes and 98 homework PDFs, 21 private unit forms and two cumulative forms. All 28 English and Pashto script hashes are held for religious wording review, and two Arabic text hashes are held for qualified recitation review. The [educator checklist](grade-2-islamiyat-educator-review.md) records the pending review of the second hadith attribution, Arabic and Seerah references.

The earlier four Grade 2 courses were baselined before import in ignored `output/local/grade2-review/before-islamiyat.json`. The previous 45 units and games, 544 PDF bytes, 143 forms and 180 script entries match the baseline. Keep the local Islamiyat assessment and examination definitions outside Git. Use `curriculum/tools/validate-grade-2-islamiyat.py` and `frontend/tests/browser/grade2-islamiyat.mjs` to reproduce checks. Use the Grade 2 review profile only. The Grade 1 database and recordings remain independent.

## Pakistan Studies development checkpoint

The isolated review bundle contains eight Pakistan Studies units with 68 mapped Punjab SNC General Knowledge outcomes, 16 bilingual topics, eight diagrams, 56 interactive rounds, 16 notes, 112 worksheets, 24 private unit forms, two private cumulative forms and 32 current narration hashes. The [coverage decision](grade-2-pakistan-studies-coverage.md) distinguishes Punjab's SNC baseline from the newer federal framework. The [content inventory](grade-2-content-inventory.json) records the full six-subject bundle. Resumable validation uses `curriculum/tools/validate-grade-2-final.py` with the ignored `before-pakistan-studies.json` snapshot and `frontend/tests/browser/grade2-pakistan-studies.mjs`.

The retained browser logs show all seven Pakistan Studies transitions and all 56 rounds passing at mobile and desktop widths. Existing subject definitions, 656 PDF files, 166 forms and 210 source entries match the pre-import snapshot. The two Arabic review blocks are part of those 210 entries, in addition to 208 narration candidates. Educator and language reviews remain open. Private assessments, local bundles and generated media remain outside Git.

## Six-subject technical acceptance

The [release report](grade-2-v2-completion-report.md) records 60 units, 383 mapped objectives, 60 games, 784 PDFs, 180 private unit assessment forms, 12 cumulative examinations and 240 narration scripts plus two Arabic review blocks. The [quality assurance record](grade-2-v2-full-quality-assurance.md) records the checks and how to repeat them. Use the [Pakistan Studies educator checklist](grade-2-pakistan-studies-educator-review.md) alongside the existing five subject reviews before broader classroom use.

Continue on `feature/complete-grade-2-v2` with the existing isolated classroom at [port 5196](http://127.0.0.1:5196/grades/2). Preserve the private assessment packs, pre-Pakistan Studies baseline and local review outputs. Narration remains a separate workstream with the existing holds. Grade 1 continues independently.

## Educator handoff

Use the [six-subject educator-review pack](grade-2-educator-review-pack.md) to open the isolated courses, prioritise Pakistan Studies curriculum alignment and safeguarding, resolve the qualified Islamiyat review, and record native-language decisions. Technical acceptance remains at the completed six-subject baseline. Educator approvals and the existing narration holds remain open.
