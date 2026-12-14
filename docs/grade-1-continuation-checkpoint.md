# Grade 1 continuation checkpoint

Branch `feature/complete-grade-1-v2` starts from narration checkpoint `e1ac1ce819c893fccb67b9bb4a7886a6397e355e`. Use this registered worktree and `git log -1` for the current commit.

Recovery found all 25 legacy Mathematics and English units, original homework, eight authored Pakistan Studies units and eight of twelve Urdu units. Science and Islamiyat authoring resumed in separate workstreams. The legacy illustration module was intact. The cumulative exam migration and classroom integration were already present. The interrupted migration test used an invalid fixture question ID, now corrected.

The builder stages protected resources under `output/local`, preserving the original curricula and narration. Private assessment input is under `output/local/grade1-authored/`. Keep that directory, generated audio and the review bundle outside Git. Source-matched audio is copied from the previous narration review.

Next action: build the private bundle as subject files arrive, verify the isolated MySQL import, run the completeness audit, and test all six journeys. Review inventory must distinguish structural checks from educator and fluent-speaker approval.

## Architecture and first import

Commit `44bab90` adds cumulative examinations to the existing assessment engine. Disposable MySQL tests and Go vet passed. The first review bundle imported 42 units and created 256 additional PDFs. Structural PDF checks passed for 656 files and 714 pages. A representative Urdu/Pashto worksheet rendered correctly. Chromium mobile checked Mathematics and English progression, exam exclusion, protected PDFs and language switching.

The incomplete review is at `http://127.0.0.1:5187/`. The next build reuses unchanged print assets via source and PDF digests. Once all source and private assessment banks are present, run `bash scripts/grade1-review.sh build`, restart only this review profile and rerun the final validators and browser checks.

## Consolidated review checkpoint

All six source sets and the corresponding private assessment banks are present. The local bundle at `output/local/grade1-review/` validates with zero structural gaps. There are 63 units, 166 topics, 189 unit tests, 12 cumulative exams, 1,008 PDFs and 11 available recordings. The latest rebuild reused every valid generated PDF. Assessment keys and local outputs are ignored by Git.

The isolated website is at `http://127.0.0.1:5187/grades/1`. Restart it with `bash scripts/grade1-review.sh start`. See the completion and QA reports and the machine-readable inventory for verified scope. The pending narration list is also available at `output/local/grade1-review/narration-queue.json`. Resume with independent curriculum and language review, then select approved narrator and section pairs from that queue. Confirm distribution rights and resolve the historical production assessment-exposure blocker before a public release.
