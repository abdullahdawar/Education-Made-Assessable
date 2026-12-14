# Grade 3 V2 technical acceptance

All six subjects are implemented in the isolated review classroom. Educator, native-language, religious wording and public distribution decisions remain pending. [Classroom](http://127.0.0.1:5197/grades/3) · [API health](http://127.0.0.1:8197/api/health) · [Educator review pack](grade-3-educator-review-pack.md)

| Subject | Units | Mapped objectives | Topics | Drawings / activities / rounds | Notes / worksheets | Unit forms / exams | Source scripts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mathematics | 12 | 53 | 35 | 12 / 12 / 84 | 24 / 168 | 36 / 2 | 70 |
| English | 12 | 102 | 36 | 12 / 12 / 84 | 12 / 84 | 36 / 2 | 36 |
| Science | 12 | 51 | 24 | 12 / 12 / 84 | 24 / 168 | 36 / 2 | 48 |
| Urdu | 10 | 69 | 29 | 10 / 10 / 70 | 10 / 70 | 30 / 2 | 29 |
| Islamiyat | 11 | 80 | 25 | 11 / 11 / 77 | 22 / 154 | 33 / 2 | 50 |
| Pakistan Studies | 8 | 50 | 17 | 8 / 8 / 56 | 16 / 112 | 24 / 2 | 34 |
| **Total** | **65** | **405** | **166** | **65 / 65 / 455** | **108 / 756** | **195 / 12** | **267** |

Mathematics also maps eight Thinking and Working Mathematically characteristics. Science includes Cambridge enquiry and Science in Context. Pakistan Studies implements the 50 primary or shared social-studies outcomes in the Punjab Grade III General Knowledge crosswalk. The crosswalk separately accounts for 28 science-side outcomes as bridge work for Punjab alignment. [Exact inventory](grade-3-content-inventory.json) · [Frameworks](grade-3-curriculum-roadmap.md)

## Validation

- The six curriculum validators checked published units, coverage, resource counts, PDF text, forms and narration hashes. The review builder checked prompt collisions across private assessments. Representative PDFs were visually checked, including the corrected shadow and conservation diagrams.
- The isolated review database imported all 65 units. Separate disposable MySQL tests, Go tests, vet, frontend tests, lint and the TypeScript production build passed.
- Browser tests covered 59 unit transitions and 455 interactive rounds at 390px and 1440px. Progression still requires two distinct final unit-assessment submissions, with repeat, draft and exam cases checked. Locked PDFs and assessment endpoints stayed protected. Teacher-reviewed responses retained pending marks.
- Grade 1 and Grade 2 worktrees remained clean and APIs responded. The Grade 2 baseline passed the byte-identity and resource checks. The Grade 2 narration preview uses a separate profile and database.
- The single Grade 3 English worker preserved existing matching recordings. All 224 eligible Bella and Adam recordings are generated, verified against current sources and registered. They total 7,829.58 seconds and 62,797,312 bytes. The recording range covers 112 English source passages within the 267-source inventory. The 155 held sources include 76 nonreligious Pashto scripts, 29 Urdu scripts and 50 Islamiyat scripts. Private evaluation excerpts are separate from registered classroom recordings. [Three Pashto samples](http://127.0.0.1:8766/samples/grade3-pashto-evaluation/index.html) · [Five Urdu samples](http://127.0.0.1:8766/samples/urdu-grade3-review/index.html) [Narration status and holds](ema-narration-progress.md)

## Grades 1–3 curriculum inventory

| Grade | Courses | Units | Inventory |
| --- | ---: | ---: | --- |
| Grade 1 | 6 | 63 | [Grade 1 inventory](grade-1-content-inventory.json) |
| Grade 2 | 6 | 60 | [Grade 2 inventory](grade-2-content-inventory.json) |
| Grade 3 | 6 | 65 | [Grade 3 inventory](grade-3-content-inventory.json) |
| **Total** | **18** | **188** | |

Before broader release, complete the educator review pack, native listening, accessibility review with learners and rights clearance for any distributed recording. The Grade 4 roadmap identifies the seven seeded subjects and the authorised framework access still needed. Grade 4 remains planning-only. [Continuation checkpoint](grade-3-continuation-checkpoint.md) · [Grade 4 roadmap](grade-4-curriculum-roadmap.md)
