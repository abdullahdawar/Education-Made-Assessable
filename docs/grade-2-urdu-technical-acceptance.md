# Grade 2 Urdu technical acceptance

[Urdu classroom](http://127.0.0.1:5196/courses/12) · [Unit 1](http://127.0.0.1:5196/units/36) · [Isolated API health](http://127.0.0.1:8196/api/health)

| Inventory | Verified count |
| --- | ---: |
| Punjab SNC 2020 Grade II outcomes mapped | 85 in 9 competencies |
| Units, topics and original diagrams | 10 units, 20 topics, 10 diagrams |
| Interactive games | 10 games, 70 configurations |
| Urdu PDFs | 10 notes, 70 worksheets |
| Private unit forms | 30 |
| Private cumulative forms | 2, with 12 questions and 48 possible marks each |
| Narration | 20 Urdu source hashes held for experimental voice review |

The first unit passed separately before the remaining units were imported. The word game passes the selected Unicode letters to the browser as one continuous string. Arabic-script glyph shaping supplies contextual joins and natural breaks. Urdu lesson, game, document and assessment content uses the `ur` field. Right-to-left content is independent of the selected application interface.

All nine transitions required two distinct final unit submissions. Starting or repeating an attempt and taking an exam did not advance unit progression. A fresh learner could not request locked notes. Unit and cumulative forms returned public Urdu prompts without answers and assigned written or oral rubric marks to teacher review.

The browser suite exercised all 70 rounds on mobile with touch and on desktop with keyboard and drag where supported. It checked incorrect feedback, undo, hints, correct results, replay and the combined Unicode word. The PDF validator extracted Urdu text from all 80 files. Representative notes and worksheets were visually inspected with the locally available Nastaliq font. Frontend tests, lint, TypeScript production build, Go tests, vet, disposable MySQL import and isolated review import passed.

The baseline comparison verified all 35 Mathematics, English and Science units and games, all 464 PDF bytes, all 111 assessment forms and all 160 previous narration candidates. The Urdu review does not alter the Grade 1 database. Educator, native Urdu and speech rights checks remain open. No Urdu audio was generated.

Run `curriculum/tools/validate-grade-2-urdu.py output/local/grade2-review` in the PDF-check environment. Its ignored `before-urdu.json` baseline was captured from the verified checkpoint before the first Urdu import. Run `frontend/tests/browser/grade2-urdu.mjs` with the existing Playwright and Chrome settings. The isolated builder reads the two ignored Urdu files under `output/local/grade2-private` and can reuse existing PDFs with `--preserve-generated`.
