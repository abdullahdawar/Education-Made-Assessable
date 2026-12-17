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
