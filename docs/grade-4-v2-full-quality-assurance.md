# Grade 4 quality assurance

## Passed at the nine-unit checkpoint

- An isolated Grade 4 MySQL instance applied migrations and imported nine units and 27 private forms. The import and inventory checks verified 128 PDFs and 48 current lesson source hashes.
- Mathematics learners opened Unit 1 initially. The two tested transitions kept direct lesson, notes and assessments locked until two distinct valid final submissions. Drafts, abandonment and repeated submissions did not count. Previously unlocked units remained accessible.
- English, Urdu and the bilingual unit checks validated lesson and PDF language, private assessment inventory, omitted answer and rubric fields, and retained teacher-review marks where submitted.
- All 63 rounds completed in browser tests at 390, 768 and 1440 pixels. Tests used simulated touch on mobile and keyboard interaction on wider viewports. They exercised incorrect feedback, hints, replay and horizontal overflow. Pashto and Urdu rendered right to left.
- The Computing activity additionally required learners to run command sequences, observe actual goal cells, correct a program and respect the block budget. Its bounded interpreter passed tests for loop counts, obstacles and edges.
- Representative local notes and worksheets were rendered with PDFKit to inspect typography and illustrations. PDF downloads were checked through classroom APIs. Physical-device and assistive-technology testing remain pending.
- Bella and Adam both played on the first Mathematics and Computing lessons at 390 and 1440 pixels. Audio responses were private and the next Mathematics unit's narration endpoint remained locked. The first Islamiyat unit returned no narration tracks.
- Frontend tests, lint, TypeScript and production build passed. Go tests and vet passed. Read-only checks confirmed that the available Grade 1–3 review APIs and the Narration Lab responded. Their databases were outside Grade 4 imports and assessment testing.

## Pending before full Grade 4 acceptance

Complete and verify all seven courses, all 14 exams and all remaining progression transitions. Test cumulative exams' independence from progression. Validate native language and subject accuracy with qualified reviewers. Re-run full regression checks once all courses are imported. Track verified audio and native listening separately in the [narration progress report](ema-narration-progress.md).

## 15 December accelerated verification

All integration runs target the disposable `grade4-accelerated-qa` profile. Port 5398 serves its frontend, and port 8398 serves its Go API. The original Grade 4 profile and Grades 1–3 remain separate.

| Executed check | Observed result |
| --- | --- |
| `python3 curriculum/tools/build-grade-2-review.py --grade 4 --output output/local/grade4-accelerated-qa --preserve-generated …` | Incremental full build and duplicate-prompt gate passed for 46 units and 632 PDFs. |
| `python3 curriculum/tools/audit-grade4-offline-resources.py output/local/grade4-accelerated-qa --output …` | Verified 46 offline inventories with SVG/PDF checks, resource and lesson hashes. |
| Go `content import` against the disposable socket | Accepted 46 units, 138 private unit forms and 10 private examination definitions. |
| `EMA_BROWSER_GRADE=4 EMA_FULL_COURSE=1 node frontend/tests/browser/grade3-mathematics.mjs mathematics` | Nine transitions, both cumulative papers, assessment privacy and 70 rounds at each of 390, 768 and 1440 px passed. |
| `EMA_BROWSER_GRADE=4 EMA_FULL_COURSE=1 node frontend/tests/browser/grade3-english.mjs` | Both cumulative forms, eight progression transitions, and all 63 rounds at each viewport passed. |
| `EMA_BROWSER_GRADE=4 EMA_FULL_COURSE=1 node frontend/tests/browser/grade3-mathematics.mjs science` | Both cumulative forms, nine progression transitions and all 70 rounds at each viewport passed. Supervised lab work remains educator evidence. |
| Provincial and Computing browser suites | The authored Pakistan Studies, Urdu, Islamiyat and Computing units passed their progression and activity checks. The Pakistan Studies and Urdu interim exams passed structural import and browser submission checks. |
| PDFKit `extract` verification | Visually sampled Pashto fractions and light notes, English spelling notes and Urdu listening and dictation notes. |
| Backend `go test ./...` and `go vet ./...` | Passed. |
| Frontend `npm test && npm run lint && npm run build` | Passed. |
| Read-only curriculum API regression | Earlier profiles returned 63 Grade 1, 60 Grade 2, 65 Grade 3 and nine established Grade 4 units. |

Additional course-specific browser logs live under the ignored QA output directory. Viewport checks are browser simulations. V3 package installation, mobile physical-device behaviour and qualified subject or native-language review remain outside this verification.

## 17 December course regression

The isolated 5398/8398 profile imported 49 units, 147 unit forms and ten cumulative or review papers. The materialization run produced 672 PDFs, and the offline audit verified 49 unit inventories. The Pakistan Studies run verified eight unlock transitions, both review exams, and all 63 rounds at each of three viewport widths. The Urdu run verified four unlock transitions, two review exams, and all 35 rounds at the same widths. The new Pashto, English and Urdu lecture samples were visually inspected. Frontend tests, lint, production build, Go tests and vet passed. The previously accepted Mathematics, English and Science source files match the prior accepted checkpoint. The earlier classroom ports were unavailable during the read-only check, so live Grade 1–3 classroom regression could not be repeated in this pass.

## 21 December disposable acceptance

The strict bundle check passed with 50 units, 259 scripts, 350 rounds, 150 private unit forms, 14 exams and 1,956 unique localized prompts. The disposable Go content import passed. The offline audit verified 50 unit inventories. The materializer rendered eight new Urdu PDFs and reused the 672 existing PDFs. Both pages of the new notes and a representative worksheet were inspected for RTL layout, Urdu glyph shaping and illustration placement.

All seven current courses passed browser checks at 390, 768 and 1440 px. The suites covered the 43 published unit transitions, the 14 private papers, the 350 rounds and the existing access and progression rules. The Computing suite now checks both review papers for private answers, pending teacher marks and independence from unit unlocking. Mathematics Bella, Adam and experimental Pashto actual playback passed at 390 and 1440 px. The Pashto check verified source and audio hashes with private cache control.

Frontend tests (31), lint, production build, Go tests, vet and a fresh disposable MySQL integration test passed. Grades 1–3 local classroom endpoints were unavailable during the read-only check. Shared-code regression passed, and live Grades 1–3 browser regression remains open. Grade 4 remains at three accepted courses. Whole-course curriculum acceptance for Computing, Islamiyat, Pakistan Studies and Urdu and the V3 package installation remain open.

## Autonomous Urdu reading checkpoint

The disposable import and strict integrity check passed for 51 units, 262 scripts, 357 interactive rounds, 153 forms, 14 papers and 1,975 unique localized prompts. The inventory verifies 688 PDFs and 51 offline units. The Urdu suite verified six progression transitions, both review papers, private teacher-observed scoring, Urdu-only PDFs and 49 rounds at each of 390, 768 and 1440 px. A targeted notes reprint preserves the poetry exercise on one page. Shared classroom and progression code were untouched in this pass.

## 22 December recovery verification

The strict private-bundle check and disposable import passed for 53 units, 271 narration sources, 371 rounds, 159 private unit forms, 14 papers and 2,032 distinct localized prompts. All 53 offline unit inventories passed, including 712 PDFs. Only 24 new PDFs were rendered. Visual review sampled the Urdu and Islamiyat notes and the Urdu worksheet.

The Urdu and Islamiyat browser suites passed at 390, 768 and 1440 px, exercising 91 rounds per viewport and eleven progression transitions across the two courses. Both sets of interim exams passed the suites' assessment checks. Frontend tests (31), lint, TypeScript production build, Go tests, vet and the disposable MySQL regression passed. The three private Grade 1 drafts passed the Go definition validator in memory with no classroom import. Grades 1–3 live profiles were unavailable. Earlier acceptance evidence remains the reference for unchanged published Grade 4 courses.

## Coordinated closure verification

The strict private-bundle check and disposable import verified 62 units, 310 source hashes, 434 interactive rounds, 186 official unit forms, 14 cumulative or review papers and 2,277 distinct localized prompts. The offline audit verified all 62 unit inventories and 816 PDFs. Existing unrelated PDFs were reused. Sampled renders covered the Urdu creative and Life Skills units, Pashto religious and Computing notes and the new English schematic map. The map grid was corrected to equal horizontal and vertical step sizes before the final import.

The full browser closure used 390, 768 and 1440 px. Computing's first run encountered the assessment endpoint's rate limit. The suite now honours its retry header, and the rerun passed. It covers the two bounded programming units and both supplementary activity units. Grade 4 requires 55 ordinary progression transitions across the seven current courses. Shared frontend tests (31), lint, TypeScript, production build, Go tests, vet and disposable MySQL integration passed.

The separate lower-grade smoke profile imported 63 Grade 1, 60 Grade 2 and 65 Grade 3 public units. It verified the course index for each grade, Science notes delivery and Pashto RTL at mobile width, and denial of the next locked lesson. Official assessments and the held Grade 1 counting resources were excluded. The profile was then stopped. This verifies the read and access paths on disposable data.

## Pakistan Studies and Islamiyat checkpoint

The final import validated 69 units, 352 exact lesson-language narration sources, 483 rounds, 207 private unit forms, 14 papers and 2,555 unique localized prompts. The offline resource audit verified every unit and 928 PDFs. Representative charts and religious practice notes were visually checked. All seven current course browser suites passed at 390, 768 and 1440 px, including progression, gated resources, private marking and RTL. Both revised Pakistan Studies papers cover 11 units, and both revised Islamiyat papers cover its 12 implemented units.

All 31 frontend tests, lint, TypeScript and production build passed. The Go suite, vet and a dedicated disposable MySQL test passed. The separate Grades 1–3 public-data regression again confirmed 63, 60 and 65 units respectively, PDF delivery, Pashto RTL and denial of access to the next locked lesson. Official lower-grade assessments and held Grade 1 counting resources were excluded. The separate profile was stopped after verification.

Six courses qualify for internal acceptance. Islamiyat retains the verified remaining curriculum gaps documented in the matrix. The Grade 4 classroom remains open for isolated review.

## Final Islamiyat acceptance

The 72-unit disposable import passed. The strict private-bundle check covered 373 language sources, 504 activity rounds, 216 private unit forms, 14 cumulative exams and 2,669 distinct localised prompts. The offline audit verified 976 PDFs and 72 original illustrations. The appendix notes were visually checked for Arabic blocks and RTL text.

The final Islamiyat browser suite completed all 14 progression transitions and 105 rounds at each of 390, 768 and 1440 px. It exercised both cumulative papers, verified that neither unlocks units, checked assessment confidentiality and pending teacher marks, and checked protected English and Pashto PDFs. Repeat and abandoned attempts did not unlock progression. Frontend tests (31), lint, production build, Go tests and Go vet passed.

All seven courses qualify for internal technical acceptance in the adopted scope. The verified source record documents the exact Hadith attributions, historical references and external review gates. [Islamiyat source verification](grade-4-islamiyat-source-verification.md)

Private narration playback also passed on Mathematics at 390 and 1440 px for Bella, Adam and OmniVoice. The experimental route verified source and media hashes. Locked narration remained protected.
