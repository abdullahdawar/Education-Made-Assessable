# Grade 4 continuation checkpoint

Grade 4 is under development on `feature/complete-grade-4-v2` from Grade 3 baseline `36ae8df65a746af3edb634393c7e0a496050c20d`. The dedicated worktree is registered in the canonical EMA VS Code workspace and attached to the milestone chat. Target date is 14 December 2026, with overall V3 delivery targeted for 31 December.

## Running local review

- [Grade 4 classroom](http://127.0.0.1:5198/grades/4)
- [Mathematics](http://127.0.0.1:5198/courses/22)
- [Numbers above and below zero](http://127.0.0.1:5198/units/1)
- [Scale, round and estimate](http://127.0.0.1:5198/units/2) after two distinct valid final submissions in Unit 1.
- [Backend health](http://127.0.0.1:8198/api/health)

Grade 4 uses the separate `grade4-review` development profile with its own MySQL data directory and Unix socket. Published resources, source hashes and audio live in ignored `output/local/grade4-review`. Private assessment definitions live in ignored `output/local/grade4-private`. Keep a secure local copy of that directory when moving worktrees. The Grade 1–3 classrooms and active narration workers retain their own profiles.

## Curriculum state

Two Mathematics units are imported. The first has signed-number and place-value reasoning. The second has scaling, rounding, and exact-versus-estimated calculation. See the [inventory](grade-4-content-inventory.json), [coverage matrix](grade-4-curriculum-coverage-matrix.md) and [QA record](grade-4-v2-full-quality-assurance.md). Complete the remaining Mathematics units and both cumulative exams. Continue with English and Science from the located Stage 4 tables. Urdu, Islamiyat and Pakistan Studies still require exact Grade IV level crosswalks. Computing can start with an offline, bounded command interpreter and prerequisite bridge while the authorised Stage 4 table is confirmed.

## Resume workflow

Set `EMA_PLAYWRIGHT_ROOT` to the local Playwright tooling directory and `EMA_CHROME_PATH` to the local Chrome executable. Set `EMA_NARRATION_LAB` to the independent existing Narration Lab.

```sh
# Start only if the Grade 4 classroom is stopped.
bash scripts/grade4-review.sh start
python3 curriculum/tools/build-grade-2-review.py --grade 4 --preserve-generated \
  --playwright "$EMA_PLAYWRIGHT_ROOT" --chrome "$EMA_CHROME_PATH"
bash scripts/grade4-review.sh import
EMA_BROWSER_GRADE=4 EMA_BROWSER_URL=http://127.0.0.1:5198 \
  node frontend/tests/browser/grade3-mathematics.mjs
```

For changes to an existing unit use `--reprint UNIT_SLUG` for that unit only. Check the current narration worker and lock before resuming. Each renderer saves source-matched completed jobs. The Peshawari Pashto worker caches completed segments and registers finished eligible tracks. The English wrapper validates and imports a complete snapshot. During rendering, use its `import` mode to register the latest finished tracks.

```sh
EMA_ENGLISH_REVIEW_GRADE=4 bash narration/grade3-english-review.sh generate
EMA_ENGLISH_REVIEW_GRADE=4 bash narration/grade3-english-review.sh import
bash scripts/pashto-review-batch.sh 4 "$PWD/output/local/grade4-review" \
  "$PWD/output/local/grade4-review" "$PWD/output/local/dev-profiles/grade4-review"
```

Keep native listening separate from technical validation. Religious review and Arabic recitation holds remain in place. Do not publish private narration or begin Grade 5 before Grade 4 acceptance.
