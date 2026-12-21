# Curriculum package integration · 15 December 2026

The converter reads specific lesson fields from the integration checkout and uses git show at 6c99dd04e19d22a0682ac5d7577545308f1b9edb for Grade 4. Retain that Git object when cloning. Grade 1 maths and English have empty V2 unit arrays. The converter reads their legacy lesson fields and only the two lesson sections of counting Markdown. Legacy synthesized IDs require editorial mapping before publication. The other courses retain unit slugs, lesson IDs, translations and hashes of exact UTF-8 bodies. Programming rounds retain activity and round IDs. No private assessment definitions, tests, worksheets with keys, audio or review-host exports are inputs.

From the project root run the following local review checks. The revision argument is the candidate release version.

```sh
python3 mobile/tools/convert.py 1
cd mobile
npx tsx tools/check-candidates.mjs
```

The first command writes unsigned JSON under output/local/int/candidates. The check signs fixtures with an ephemeral Ed25519 key, supplies a simulated range transport, verifies each installed projection and renders each unit with English, Pashto and Urdu selected. Fallback language is permitted. It also searches the bounded robot configurations for a valid solution. This is structural coverage, not a translation or pedagogy review.

| Source | Reading candidates | Units | Sections |
| --- | ---: | ---: | ---: |
| Grade 1 | 6 | 63 | 188 |
| Grade 2 | 6 | 60 | 142 |
| Grade 3 | 6 | 65 | 166 |
| Grade 4 snapshot | 7 | 46 | 140 |
| Total | 25 | 234 | 636 |

Grade 1 Mathematics has 13 units and English has 12. Grade 4 Computer Science has two units and 14 bounded programs. The interpreter is adapted from the tracked Grade 4 programGrid.ts with explicit bounds before execution. The source checkpoint also includes drafts. Treat every output as a local candidate. No course has publication approval through this workflow.

The course menu has 39 slots. Grades 5–6 have no imported releases here. Only two Grade 1 maths units have integrated practice grading. Reading units cannot award credit. Historical practice revisions stay separate when a reader-only revision arrives. Review mappings for activities other than counters, sequences and bounded robot commands, printable resources, legacy illustrations, language completeness and narration before broader rollout.

## Authenticated local demonstration

TestPilot generated a new projection in a private directory, granted one synthetic learner five courses, and used transient test signatures. Chrome installed all five over loopback TLS. It reopened them offline, checked unit counts, selected the last unit, checked right-to-left rendering for Pashto and Urdu and completed a robot exercise with no change to the three recorded practice submissions.

| Course | Installed reading units |
| --- | ---: |
| Grade 1 Mathematics | 13 |
| Grade 1 English | 12 |
| Grade 3 Mathematics | 12 |
| Grade 2 Urdu | 10 |
| Grade 4 Computer Science | 2 |

The original Grade 4 snapshot was 3fa48fb. Only Grade 4 Urdu changed at 6c99dd0. The 25-course checker verified the updated four-unit Urdu projection. The five browser-tested projections remained byte-identical. The original snapshot produced 233 units and 633 sections. The updated snapshot adds one unit and three sections. These are review fixtures; official course completion, practice parity and language review remain separate.

## Signed reference revision · 21 December 2026

The 15 December reading projections above remain regression fixtures. The new reference converter in mobile/tools/reference.py reads the public mathematics lessons, diagrams, checks, number-name chart, game data and original figures. It builds a separate practice release under an ignored private directory. pypdf copies student worksheet pages 1–7 only, drops annotations and actions and rejects unexpected page counts or encrypted input. Source PDFs remain unchanged. Check the [coverage matrix](offline-functional-coverage-matrix.md) for current totals.

The pilot signs two practice revisions and a later reading revision with ephemeral test credentials. The reading update retains prior practice and history. A separate, synthetic test tone is added by the test harness. Neither signing nor a classroom-use decision authorizes recording redistribution. For release require exact approved per-language script hashes, reviewed compliant WAV digests, rights expiry and educational and voice approval. No automatic conversion of held MP3s or transfer of classroom credentials.
