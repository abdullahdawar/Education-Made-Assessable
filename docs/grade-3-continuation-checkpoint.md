# Grade 3 continuation checkpoint

Branch `feature/complete-grade-3-v2` starts from Grade 2 `e1680cc8c64ac5c2f56840b6ea8d7dc841db02e3`. The dedicated checkout is registered in the canonical EMA VS Code workspace. [Six-subject roadmap](grade-3-curriculum-roadmap.md) · [Mathematics matrix](grade-3-mathematics-coverage.md) · [Acceptance record](grade-3-mathematics-technical-acceptance.md)

## Isolation and baseline

The Grade 3 launcher uses profile `grade3-review`, frontend 5197, API 8197, and a worktree-local MySQL instance reachable only through its Unix socket. Grade 3 resources and its source-hash queue live under ignored `output/local/grade3-review`. Private assessments live under ignored `output/local/grade3-private`.

The Grade 1 platform baseline is `43b5fe36639a3e4fabc338b57d8d544fc26a5d27`. Its existing checkpoints record 63 units, 333 registered recordings including 79 imported Peshawari Pashto tracks, and 15 held Islamiyat passages. The Grade 2 release records 60 units, 784 PDFs, 192 private assessment forms including exams, 240 narration candidates and two held Arabic blocks. Both previous worktrees were clean and their existing APIs responded during Grade 3 review. Their database, content and audio files were outside the Grade 3 import.

## Mathematics and narration checkpoint

All twelve Mathematics units and both 48-mark cumulative exams are built and imported. The complete validator verifies 53 content objectives, eight separately mapped Thinking and Working Mathematically characteristics, 35 bilingual topics, 12 illustrations, 84 game rounds, 24 notes PDFs, 168 worksheets, 36 private unit assessments and 70 narration source hashes. Preserve the private forms and exams in `output/local/grade3-private` and generated resources in `output/local/grade3-review`.

See the [technical acceptance record](grade-3-mathematics-technical-acceptance.md) for the tested scope and [parallel narration progress](ema-narration-progress.md) for generation and review status. The [English coverage matrix](grade-3-english-coverage.md) maps 102 verified objectives. Mathematics technical acceptance passed. All twelve English units and both exams are imported. The [English technical review](grade-3-english-technical-acceptance.md) records passing browser, resource and curriculum checks. All twelve Science units and both exams are imported, with 51 mapped objectives. See the [Science review](grade-3-science-technical-acceptance.md) for acceptance and playback evidence. Science progression, game and English playback acceptance passed. All ten Urdu units and both exams are imported, with 69 mapped Punjab outcomes. The [Urdu review](grade-3-urdu-technical-acceptance.md) records passing curriculum, resource and browser tests. All eleven Islamiyat units and both exams are imported. The [Islamiyat review](grade-3-islamiyat-technical-acceptance.md) records passing browser acceptance and the retained religious holds. Pakistan Studies is imported and passed its curriculum, progression and game checks. All six subjects are implemented. See the [Grade 3 technical acceptance report](grade-3-v2-completion-report.md), [exact inventory](grade-3-content-inventory.json) and [educator review pack](grade-3-educator-review-pack.md). Use the [Grade 4 roadmap](grade-4-curriculum-roadmap.md) for planning only.

Set `EMA_PLAYWRIGHT_ROOT` and `EMA_CHROME_PATH` to the existing Playwright tooling directory and Chrome executable. From the Grade 3 root:

```sh
python3 curriculum/tools/build-grade-2-review.py --grade 3 --preserve-generated \
  --playwright "$EMA_PLAYWRIGHT_ROOT" --chrome "$EMA_CHROME_PATH"
# Start an isolated classroom if it is stopped.
EMA_EXPERIMENTAL_NARRATION=1 bash scripts/grade3-review.sh start
# In a separate terminal, load an updated bundle without restarting.
bash scripts/grade3-review.sh import
bash scripts/grade3-review.sh health
EMA_FULL_COURSE=1 node frontend/tests/browser/grade3-mathematics.mjs
```

The builder defaults to Grade 2 for existing callers. Preserve the private Grade 3 pack across restarts. After updating an authored unit, pass its slug with `--reprint` when preserving generated PDFs.

## Reopen the isolated review

From the Grade 3 checkout, start with `EMA_EXPERIMENTAL_NARRATION=1 bash scripts/grade3-review.sh start`. Use `bash scripts/grade3-review.sh stop` to stop it and run the same start command to restart it. Use `bash scripts/grade3-review.sh health` or the [API health route](http://127.0.0.1:8197/api/health) to verify readiness. While the service is running, `bash scripts/grade3-review.sh import` loads updated grade-specific content without a restart.

The private assessment packs, generated PDFs and media are local dependencies of this review checkout. Preserve them in their ignored locations when recovering the environment. See [English narration replay and local evaluation](grade-3-narration-review.md) for resuming the manifest-based workflow. [Classroom](http://127.0.0.1:5197/grades/3) · [Narration Lab](http://127.0.0.1:8766/)
