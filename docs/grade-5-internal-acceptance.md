# Grade 5 internal acceptance

**7/7 courses accepted against the implemented internal scope.** The [isolated classroom](http://127.0.0.1:5505/grades/5) uses a disposable MySQL profile. The existing classroom profile retains its data. Grade 6 remains unopened.

| Course | Units | References | Lessons | Activity rounds | Notes | Homework | Unit forms | Cumulative papers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| [Mathematics](grade-5-mathematics-coverage.md) | 11 | 51 | 23 | 77 | 22 | 154 | 33 | 2 × 33 marks |
| [English](grade-5-english-coverage.md) | 8 | 25 | 17 | 56 | 8 | 56 | 24 | 2 × 25 marks |
| [Science](grade-5-science-coverage.md) | 10 | 59 | 21 | 70 | 20 | 140 | 30 | 2 × 27 marks |
| [Urdu](grade-5-urdu-coverage.md) | 7 | 10 | 14 | 49 | 7 | 49 | 21 | 2 × 21 marks |
| [Pakistan Studies](grade-5-national-course-coverage.md) | 9 | 11 | 18 | 63 | 18 | 126 | 27 | 2 × 27 marks |
| [Islamiyat](grade-5-islamiyat-coverage.md) | 11 | 13 | 22 | 77 | 22 | 154 | 33 | 2 × 33 marks |
| [Computer Science](grade-5-computing-coverage.md) | 5 | 7 | 10 | 35 | 10 | 70 | 15 | 2 × 15 marks |
| **Total** | **61** | **176** | **125** | **427** | **107** | **749** | **183** | **14** |

The audited bundle has 61 original illustrations, 856 PDFs, 2,085 distinct localised prompts and 221 source-hashed narration records. All seven browser suites passed at 390, 768 and 1440 px. They covered 54 progression transitions, private grading and assessment responses, PDF access, all activity rounds, feedback, replay and RTL where applicable. Both cumulative papers per course were included in the private structural and browser checks. The shared frontend tests, lint, production build, Go tests, vet, full private import and offline integrity checks passed.

Earlier-grade regression used a separate disposable profile. The 260-unit Grades 1–4 fixture contained 3,632 PDFs. Checks covered subject entry points across all four grades, the Grade 1 assessment hold and locked endpoints, Grade 2 progression, Grade 3 English and Grade 4 Computing. Firefox and WebKit Grade 1–4 RTL classroom smoke tests passed at 390 and 1440 px. A stale Grade 4 fixture failed its first Computing check. The full fixture was recovered, reimported and passed. These are targeted earlier-grade checks.

Bella, Adam and private OmniVoice playback passed at 390 and 1440 px. The Pashto test verified matching source and audio hashes and a protected next-unit narration endpoint.

At handoff, 58 English and 22 experimental Pashto tracks had been registered in the acceptance profile. Local launch agents are continuing the 89-source English and 72-source Pashto queues. The five additional Pashto speech drafts preserve the original lesson hashes. The remaining 60 candidates are held for religious wording, qualified Arabic recitation or an experimental Urdu voice. Native-listening review and distribution rights remain release gates.

The course coverage documents distinguish selected official objectives from EMA internal coverage. Formal certification and independent educator and native-language review remain pending. Islamiyat's six appendix excerpts have traceable sources, and school-specific Nazra and worship observation belong to a qualified teacher. Audio and private assessment definitions remain local.

[Machine-readable completion ledger](grade-5-completion-ledger.json) · [Stream B inventory with assessment and examination versions](grade-5-stream-b-inventory.json)
