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
