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
