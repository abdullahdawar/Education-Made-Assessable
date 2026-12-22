# Grade 4 continuation checkpoint

Grade 4 is under development on `feature/complete-grade-4-v2` from Grade 3 baseline `36ae8df65a746af3edb634393c7e0a496050c20d`. The dedicated worktree is registered in the canonical EMA VS Code workspace and attached to the milestone chat. Target date is 16 December 2026, with overall V3 delivery targeted for 31 December.

## Running local review

- [Grade 4 classroom](http://127.0.0.1:5198/grades/4)
- [Mathematics](http://127.0.0.1:5198/courses/22)
- [Numbers above and below zero](http://127.0.0.1:5198/units/1)
- [Scale, round and estimate](http://127.0.0.1:5198/units/2) after two distinct valid final submissions in Unit 1.
- [Unknowns, parity and patterns](http://127.0.0.1:5198/units/3) after the Unit 2 transition.
- [First programs and loops](http://127.0.0.1:5198/units/4) in Computer Science.
- [Reading between the lines](http://127.0.0.1:5198/units/5) in English.
- [Skeletons and movement](http://127.0.0.1:5198/units/6) in Science.
- [Citizenship, rights and responsibilities](http://127.0.0.1:5198/units/7) in Pakistan Studies.
- [Urdu reading with understanding](http://127.0.0.1:5198/units/8).
- [Simplicity and consideration](http://127.0.0.1:5198/units/9) in Islamiyat.
- [Backend health](http://127.0.0.1:8198/api/health)

Grade 4 uses the separate `grade4-review` development profile with its own MySQL data directory and Unix socket. Published resources, source hashes and audio live in ignored `output/local/grade4-review`. Private assessment definitions live in ignored `output/local/grade4-private`. Keep a secure local copy of that directory when moving worktrees. The Grade 1–3 classrooms and active narration workers retain their own profiles.

## Curriculum state

The accelerated branch recovered and technically accepted Mathematics, English and Science, including both private examinations for each. Other courses remain partially aligned. It also adds civic, Urdu, Islamiyat and Computing work, with interim review exams in Urdu and Pakistan Studies. The [completion report](grade-4-v2-completion-report.md) and [inventory](grade-4-content-inventory.json) distinguish this from full Grade 4 acceptance.

Use the [accelerated review classroom](http://127.0.0.1:5398/grades/4) for the new units. Its API is on 8398 and its dedicated disposable profile is `grade4-accelerated-qa`. The established 5198/8198 review stays on the nine-unit checkpoint to preserve its current narration and learner state. The new QA profile uses its own database, private import and PDF directory. Use the QA profile for browser progression checks or assessment submissions during development.

Outstanding work includes the remaining Urdu and Pakistan Studies outcomes, authorised Computing edition and course completion, and verified Islamiyat content with qualified Seerah and Nazra review. [Offline compatibility handoff](grade-4-offline-compatibility-handoff.md) · [Quality assurance](grade-4-v2-full-quality-assurance.md)

## Resume workflow

Set `EMA_PLAYWRIGHT_ROOT` to the local Playwright tooling directory and `EMA_CHROME_PATH` to the local Chrome executable. Set `EMA_NARRATION_LAB` to the independent existing Narration Lab.

```sh
qa="$PWD/output/local/grade4-accelerated-qa"
python3 curriculum/tools/build-grade-2-review.py --grade 4 --output "$qa" --preserve-generated \
  --playwright "$EMA_PLAYWRIGHT_ROOT" --chrome "$EMA_CHROME_PATH"
python3 curriculum/tools/audit-grade4-offline-resources.py "$qa" --output "$qa/offline-inventory.json"
# Run only if the disposable QA profile is stopped.
EMA_DEV_PROFILE=grade4-accelerated-qa EMA_BUNDLE="$qa/import.json" EMA_ASSETS="$qa" \
  EMA_WEB_PORT=5398 EMA_API_PORT=8398 EMA_EXPERIMENTAL_NARRATION=1 bash scripts/dev.sh start
EMA_BROWSER_GRADE=4 EMA_FULL_COURSE=1 EMA_BROWSER_URL=http://127.0.0.1:5398 \
  node frontend/tests/browser/grade3-mathematics.mjs mathematics
```

If QA is already running, import the new bundle using its own socket and CLI. Check that both QA ports and the saved QA socket are inactive before moving a stale runtime lock aside. For changes to an existing unit use `--reprint UNIT_SLUG` for that unit only. Check the current narration worker and lock before resuming. The accelerated English batch uses the disposable QA asset directory, an immutable copy of the import and a separate manifest. Its progress is under that directory. Each renderer saves source-matched completed jobs. The Peshawari Pashto worker caches completed segments and registers finished eligible tracks. The English wrapper validates and imports a complete snapshot. During rendering, use its `import` mode to register the latest finished tracks. The local continuation processes rescan the latest bundle after the active locks clear, reusing valid tracks and saved segments.

```sh
EMA_ENGLISH_REVIEW_GRADE=4 bash narration/grade3-english-review.sh generate
EMA_ENGLISH_REVIEW_GRADE=4 bash narration/grade3-english-review.sh import
bash scripts/pashto-review-batch.sh 4 "$PWD/output/local/grade4-review" \
  "$PWD/output/local/grade4-review" "$PWD/output/local/dev-profiles/grade4-review"
```

Keep native listening separate from technical validation. Religious review and Arabic recitation holds remain in place. Do not publish private narration or begin Grade 5 before Grade 4 acceptance.

## 17 December Stream A handoff

The isolated accelerated bundle now includes nine Pakistan Studies units and five Urdu units. Grade 4 remains at three technically accepted courses. The [Stream B inventory](grade-4-stream-b-inventory.json) records those accepted courses' public practice configuration, assessment versions and private-review narration metadata. The [dependency register](grade-4-external-dependency-register.md) names the school owners and required source editions for the remaining reviews. Keep the accelerated and established profiles separate.

## 21 December Stream A continuation

The disposable 5398/8398 profile imports 50 units, 150 private unit forms and 14 private exams. Four private Computing and Islamiyat review papers were recovered from the local checkpoint. The new Urdu sentence workshop covers seven mapped outcomes, adds eight PDFs and updates both interim Urdu papers. Rebuild with `--preserve-generated` and retain the private definitions on the review host.

Keep the acceptance count at three. Use the [coverage matrix](grade-4-curriculum-coverage-matrix.md), [educator pack](grade-4-educator-review-pack.md) and [dependency register](grade-4-external-dependency-register.md) to close the remaining verified scope before any Grade 5 work. The [narration report](ema-narration-progress.md) records the restarted exact-source Pashto queue and the remaining English jobs. Resume the frozen queue from its manifest and segment cache.

## Autonomous authoring continuation

The latest Urdu reading lab closes five previously unmapped Reading rows and records observed reading separately from digital practice. Keep the [category-by-category acceptance record](grade-4-acceptance-categories.md) current. Continue with the remaining numbered Urdu rows in the matrix, use the PBS linked map path for map-reading practice and retain the [no-default configurable Nazra record](grade-4-nazra-educator-record.md). The eligible Grade 4 narration worker still uses its frozen intake, and the three new Urdu sources remain on the experimental-voice hold.

## 22 December recovery

The previous pushed reading checkpoint was intact and the QA import contained the new reading unit. The Urdu writing studio now brings the imported total to 52 units. Resume the exact remaining Urdu rows in the matrix. Use the [offline census activity](grade-4-pakistan-census-practice.md) and the existing configurable Nazra record without relaxing map or recitation approval gates. The [Grade 1 remediation handoff](grade-1-counting-remediation-handoff.md) records protected drafts and the conditions for a restricted Stream C mapping. H1 remains held.

The First Revelation unit brings the final 22 December import to 53 units. Its English and Pashto lesson summaries cite the source texts. Six new script sources remain on religious hold. Continue with the remaining verified Seerah domains separately from qualified Nazra and wording review.

The closure batch adds seven units across Urdu, Pakistan Studies, Islamiyat and Computing. Current Grade 4 contains 60 units, 420 rounds, 800 PDFs, 180 private unit forms and 14 papers. Preserve the accepted three courses and use the [coverage matrix](grade-4-curriculum-coverage-matrix.md) to close remaining evidence. The new computing outcomes are labelled EMA and supplement the two verified Cambridge objectives. The Grade 1 assessment hold and all narration approval gates remain active. Grade 5 remains outside this checkpoint.

The final closure import contains 62 units, 434 rounds and 816 PDFs. Urdu includes all 85 numbered rows and Computing has a complete four-unit internal EMA scope across five strands. Both qualify for the Stream B private integration manifest after technical verification. Pakistan Studies and Islamiyat verification covers the implemented course scope, with remaining curriculum work tracked in the [acceptance report](grade-4-v2-completion-report.md).

The final-two-course pass closes Pakistan Studies for internal acceptance with eleven units and two 33-mark papers. Islamiyat has twelve tested units and two 36-mark papers with remaining verification work itemised in the matrix. Grade 4 is not frozen. Grade 5 opening work is isolated in its own worktree, with no dependency on the remaining Islamiyat acceptance changes. Preserve all holds.

## Final internal closure

Grade 4 has seven internally accepted courses in the disposable classroom at [port 5398](http://127.0.0.1:5398/grades/4), with 72 units, 218 lessons, 504 rounds, 976 PDFs, 216 private unit forms and 14 cumulative papers. The final Islamiyat additions are the five exact appendix Hadith, early converts and Umar, and Uthman, cleanliness and water. The two 45-mark papers cover all fifteen units. The exact Arabic sources, edition and differing collection labels are in the [source verification](grade-4-islamiyat-source-verification.md).

The [release gate status](grade-4-acceptance-categories.md), [final report](grade-4-v2-completion-report.md) and [Stream B handoff](grade-4-stream-b-inventory.json) are the closure references. Preserve the disposable import and protected local definitions. Record educator, native-language, religious and rights approvals separately. Continue Grade 5 in its own worktree.

The Grade 4 handoff captured 272 source-matched Bella/Adam tracks and 93 experimental Pashto tracks registered in the isolated classroom. The 93 admitted Pashto jobs completed with zero recorded failures. Sixteen other nonreligious Pashto sources require spoken-number preparation before admission. Pending native listening and distribution clearance remain explicit. All 86 Islamiyat English/Pashto sources retain religious wording review and all three Arabic blocks retain qualified recitation holds.
