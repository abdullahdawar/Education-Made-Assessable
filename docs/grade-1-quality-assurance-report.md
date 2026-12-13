# Grade 1 quality assurance

## Structural and functional verification

- The Grade 1 validator passed for all 63 units. It checked 166 topics, bilingual note availability, illustrations, activities, resource paths, exactly seven homework files per presentation per unit, three published-in-review unit tests per unit, and two cumulative exams per course. Declared Cambridge roadmap references mapped 36/36 Mathematics, 90/90 English and 35/35 Science. Mapping presence does not establish independent pedagogical approval.
- Disposable MySQL migrations and Go tests and vet passed. The actual private review import succeeded on restart. Tests cover repetition, unlocking, course exam exclusion, protected assets, stale audio, corrupt audio and response privacy.
- The frontend unit suite passed 30 tests. Lint and production build passed.
- Chromium review exercised all six Grade 1 subjects at 390 and 1440 pixels. Firefox and WebKit exercised Science, Urdu and Islamiyat at 390 pixels. Checks covered lesson access, RTL, protected PDFs, configurable practice where present, both exams and the unit unlocking rule. Learners are isolated between subjects in the automated run to respect the live request limit. Existing specialized Maths games retain their unit and legacy regression tests.
- The existing narration suite passed on the new review environment at 390 and 1440 pixels. The 11 source-matched clips comprise eight English and three experimental Pashto recordings. A further 487 entries are queued or held for subject review or appropriate models, including code-switched text. See the inventory for section and narrator IDs.
- The PDF checker opened all 1,008 student files, covering 1,070 pages. Homework was checked for exactly one page, and all pages for text and plausible dimensions. Representative rendered samples were visually checked for Urdu script and Pashto and Arabic layout. Visual review was sampled. New browser-printed worksheets still need a full accessibility and PDF tagging audit.
- Browser screenshots and local logs are staged under `output/local/grade1-review/`. Assessment keys, generated student materials and audio remain outside Git. The review server uses its own MySQL data directory.

## Scope of approval

These tests establish software behavior and structural coverage in a local development review. They do not certify each authored item, translation, practical assessment or diagram. Independent educator, language and accessibility reviews remain release gates, along with distribution rights and historical assessment-exposure remediation.
