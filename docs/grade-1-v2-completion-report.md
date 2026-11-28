# Grade 1 V2 local review

The private review uses all six Grade 1 courses in the shared V2 classroom. The authoring sources are under `curriculum/grade-1-v2/`. The [coverage matrix](grade-1-curriculum-coverage-matrix.md) records the units, referenced objectives and available coursework. The [machine-readable inventory](grade-1-content-inventory.json) records the same development checks, asset counts and narration queue.

Mathematics follows the existing Cambridge Primary 0096 Stage 1 roadmap, including equal sharing and doubles as foundations. English preserves the existing Cambridge Primary 0058 Stage 1 sequence and English target-language material. The local build groups existing English text by instructional role, while keeping the first lecture's source intact for its existing recordings. Science follows the eight-unit Cambridge Primary Science 0097 Stage 1 roadmap and separates observation from simulated practice. Existing Mathematics and English PDF resources are retained.

Urdu combines the Punjab syllabus listing with the NCC progression grid as a detailed crosswalk. Pakistan Studies maps to the applicable General Knowledge topics. Islamiyat uses the Punjab listing and the NCC Grade I outcomes crosswalk. The later federal implementation notice does not establish a Punjab adoption date. Project unit titles and classroom activities are original. Source and jurisdiction notes appear beside each subject in the coverage matrix.

## Start the local review

From the registered V2 worktree, run:

```sh
bash scripts/grade1-review.sh start
```

Open [Grade 1 subject selection](http://127.0.0.1:5187/grades/1). To stop the profile, run `bash scripts/grade1-review.sh stop`. Use `bash scripts/grade1-review.sh build` to refresh the bundle before starting. The build uses the existing migrated Grade 1 basis at `output/local/v2-grade-1`, the local Playwright tools and Chrome. Use `EMA_CHROME_PATH` for a different Chrome binary. Protected assessment manuscripts are under `output/local/grade1-authored/`. Keep them private and retain a local backup for rebuilds. Source-matched recordings come from the existing private narration review.

The review profile has its own MySQL data directory and only loopback listeners. Three unit tests contribute to a two-distinct-submissions requirement. The two cumulative examinations use the same private marking and attempt engine, with their slots excluded from unit progress. Adult-observed and subjective work stays pending. Course material, generated student PDFs, private keys and the review database have separate roles. Assessment answer keys stay outside Git and student APIs.

## Release gates

- Independent educator review of coverage and age suitability, scoring and formal assessment evidence.
- Fluent English/Pashto review and specialist Urdu, Qur’anic Arabic and Islamiyat review, including rendered script. Audio holds include mixed-language target text and recitation needing a qualified reader.
- Full production accessibility review and confirmation of asset distribution rights. The experimental Pashto voice stays local.
- Historical answer-key exposure remediation and production route audit, tracked separately from this local milestone.

## Verified inventory

The isolated build contains 63 units, 166 lecture topics, 64 activities, 126 lecture-note PDFs and 882 homework PDFs. It has 189 distinct unit tests with 375 questions and 12 cumulative exams with 81 questions. Eleven matched recordings are available, and 487 additional recording entries are listed in the queue. See the [quality assurance report](grade-1-quality-assurance-report.md) for test scope and remaining reviews.

## Final acceptance audit

The live review bundle at `http://127.0.0.1:5187/grades/1` was checked independently of the prior summary. All 63 units have seven homework worksheets in each of the English and Pashto presentations and three local digital unit tests with distinct prompt sets. All six courses have two cumulative digital exams. No lesson bodies are empty and no identical English lesson bodies recur within a subject. The [inventory](grade-1-content-inventory.json) gives per-unit totals. Objective counts below count declarations and distinct reference identifiers separately because one curriculum reference can support multiple learning outcomes.

| Subject | Units | Topics | Objective declarations / distinct references | Activities | Note PDFs | Homework PDFs | Unit tests | Exams |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mathematics | 13 | 35 | 36 / 36 | 14 | 26 | 182 | 39 | 2 |
| English | 12 | 45 | 90 / 90 | 12 | 24 | 168 | 36 | 2 |
| Science | 8 | 23 | 41 / 35 | 8 | 16 | 112 | 24 | 2 |
| Urdu | 12 | 27 | 46 / 37 | 12 | 24 | 168 | 36 | 2 |
| Pakistan Studies | 8 | 16 | 16 / 8 | 8 | 16 | 112 | 24 | 2 |
| Islamiyat | 10 | 20 | 10 / 10 | 10 | 20 | 140 | 30 | 2 |

Cambridge objective identifiers reconcile with the verified Stage 1 roadmap inventories, 36/36 in Mathematics, 90/90 in English and 35/35 in Science. Urdu references map 37 distinct outcomes from the NCC Grade 1 progression grid and use the Punjab listing for jurisdiction. Pakistan Studies and Islamiyat cite eight and ten source groupings respectively. Those groupings are thematic crosswalks and still need a clause-by-clause independent check of the Punjab-applicable outcomes.

The exam audit found 13 Mathematics, 12 English and 12 Urdu cumulative questions reused verbatim from their unit tests. Those exams function as cumulative practice. The follow-up below records their replacement. Seven English notes retain an audio-verification status line. Oral performance, handwriting and practical Science depend on adult observation. Islamiyat recitation and memorization are guided using an approved mushaf and a qualified adult.

### Narration triage

The 487-entry baseline is mutually exclusive. Entries whose assigned model cannot handle the source script are classified under mixed language before considering locale. A quality hold applies to otherwise English-compatible passages with phonics instructions, silent rehearsal, recitation guidance or an explicit audio-review notice.

| Category | Entries |
| --- | ---: |
| English ready for private generation | 230 |
| Experimental Pashto on pronunciation and fluency hold | 158 |
| Unsupported mixed-language or script input | 73 |
| Licensing or quality hold | 26 |

Kokoro's published model terms are Apache-2.0, and the upstream voice list includes Bella and Adam. The authorized local review batch uses the installed FP32 presets and keeps all generated assets in Git-ignored staging. Distribution rights for any material and public release of recordings are separate checks. Staged tracks leave the review MySQL data untouched. [Model terms](https://huggingface.co/hexgrad/Kokoro-82M) · [Voice inventory](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md)

The local files `output/local/grade1-acceptance/classifications.json`, `eligible.json` and `english-tracks.json` have the classification, filtered source and completed manifest. After the current writer exits, rerun `bash output/local/grade1-acceptance/resume.sh` from this worktree. The generator verifies and skips valid prior files. Log files and the completed manifest are the authoritative live counts.

### Outgoing range and authentication

The verified remote base was `a14f3306bc35f6a20c13cf390432ad8e635b47f8`. The outgoing implementation range contained 45 changed text files. A path, diff and tracked-content inspection found no credentials, private assessment banks, restricted audio or speech weights, raw datasets or unrelated payloads. Authored student practice feedback is part of the coursework. Existing historical answer-key exposure remains a separate release gate.

SSH reported `Permission denied (publickey)` even when selecting the local Education key explicitly. The SSH agent had no loaded identities. Earlier HTTPS and GitHub connector attempts lacked write access. No history or repository credential configuration changed. Add only the public key to the GitHub account with repository write access, verify that SSH identifies the intended account, and push with the explicit identity. [GitHub SSH key setup](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account)

### Follow-up · Cumulative examination independence

The 37 previously identified verbatim overlaps were replaced in the private banks: 13 Mathematics, 12 English and 12 Urdu. Each replacement keeps its original exam slot, item ID, marks, type and mapped skill. The short-answer or choice requirements remain in both presentations. Educator item-difficulty comparison is pending. The review bundle builder and completeness validator now reject examination collisions against unit tests and other examination items in either locale. The check normalizes capitalization, punctuation and whitespace and flags high-similarity prompts. It is a regression screen for near copies.

All 12 revised exams were submitted against a separate disposable database. The scoring check verified 53 automatically marked points and 30 points pending adult review, no answer or rubric data in student responses, unchanged objective counts, and an unchanged locked next unit after both cumulative submissions in every subject. The Go/MySQL suite separately rechecked two-distinct-unit-tests progression. No PDFs were regenerated. The new local exam review runs at `http://127.0.0.1:5188/grades/1`. The prior populated review database remains available separately.

See the [prioritized educator checklist](grade-1-educator-review-checklist.md) for outstanding curriculum, language, assessment and accessibility review. Similar prompts between unit tests themselves were observed in Pakistan Studies and Islamiyat and are listed for educator review.

## Private narration checkpoint

The [narration checkpoint](grade-1-narration-checkpoint.md) records the final review environment, resumable queue and validation. The [subject narration report](grade-1-narration-language-policy.md) records coverage and model provenance. The [current private classroom](http://127.0.0.1:5191/grades/1) retains 238 English recordings and 16 experimental Urdu excerpts. Three rejected Pashto recordings were moved out of active review and archived in the independent Lab. See the [Peshawari Pashto checkpoint](peshawari-pashto-continuation-checkpoint.md). The assessment revisions and coursework totals above remain in effect.
