# Grade 4 quality assurance

## Passed at the first two-unit Mathematics checkpoint

- An isolated Grade 4 MySQL instance successfully applied migrations and imported two units and six private forms.
- The browser suite retrieved all 32 bilingual PDFs and verified their PDF signatures. Representative English and Pashto notes and Urdu-script Pashto worksheet pages were rendered with PDFKit for visual checks. Both illustrations loaded in the classroom.
- Unit 1 opened initially. Unit 2's direct lesson, downloadable resource and assessment URLs were denied before unlock. Saving a draft, abandoning it, submitting only one assessment and repeating that assessment each left Unit 2 locked. Submitting a distinct second assessment opened Unit 2 and left Unit 1 accessible.
- Private assessment rubrics and answer values were absent from learner payloads. Long answers retained pending educator marks. The new units do not change the progression or scoring implementation.
- Both seven-round activities completed and replayed at 390, 768 and 1440 pixels. The mobile test used Pashto RTL and simulated touch. Tablet and desktop used English and keyboard controls. Incorrect feedback, hints and horizontal overflow were checked. These were browser viewport tests.
- Frontend unit tests, lint, TypeScript and production build passed. Go tests and vet passed.
- Existing Grade 2 and Grade 3 review classrooms and the independent Narration Lab responded on their existing ports during the Grade 4 checkout. Their active databases were outside the import and assessment tests.

- Bella and Adam both played on the first Mathematics lesson at 390 and 1440 pixels. Audio responses were private and the next unit's narration endpoint remained locked.

## Pending before full Grade 4 acceptance

Complete and verify all seven courses, all 14 exams and all remaining progression transitions. Test cumulative exams' independence from progression. Validate native-language and subject accuracy with qualified reviewers. Check touch hardware and assistive technology with the educator cohort. Re-run the full regression suite once all courses are imported. Track verified audio and native listening separately in the [narration progress report](ema-narration-progress.md).
