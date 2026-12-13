# Grade 3 continuation checkpoint

Branch `feature/complete-grade-3-v2` starts from Grade 2 `e1680cc8c64ac5c2f56840b6ea8d7dc841db02e3`. The dedicated checkout is registered in the canonical EMA VS Code workspace. [Six-subject roadmap](grade-3-curriculum-roadmap.md) · [Mathematics matrix](grade-3-mathematics-coverage.md) · [Acceptance record](grade-3-mathematics-technical-acceptance.md)

## Isolation and baseline

The Grade 3 launcher uses profile `grade3-review`, frontend 5197, API 8197, and a worktree-local MySQL instance reachable only through its Unix socket. Grade 3 resources and its source-hash queue live under ignored `output/local/grade3-review`. Private assessments live under ignored `output/local/grade3-private`.

The Grade 1 platform baseline is `43b5fe36639a3e4fabc338b57d8d544fc26a5d27`. Its existing checkpoints record 63 units, 333 registered recordings including 79 imported Peshawari Pashto tracks, and 15 held Islamiyat passages. The Grade 2 release records 60 units, 784 PDFs, 192 private assessment forms including exams, 240 narration candidates and two held Arabic blocks. Both previous worktrees were clean and their existing APIs responded during Grade 3 review. Their database, content and audio files were outside the Grade 3 import.

## Continue with Unit 3

Mathematics Units 1–2 are authored and imported. Together they cover 11 of 53 content objectives with six bilingual topics, two diagrams, 14 game rounds, four notes PDFs, 28 worksheets, six private forms and 12 source-hashed narration entries. The Grade 3 browser regression verifies that Unit 2 denies lessons, PDFs and assessment access until two distinct final submissions. Saving and abandoning a draft and repeating the first test do not unlock it. Unit 1 remains accessible.

Continue with Addition and subtraction. Units 3–12 and both Mathematics exams remain open, followed by English, Science, Urdu, Islamiyat and Pakistan Studies. Native language and educator approvals remain pending. All narration holds remain active.

Set `EMA_PLAYWRIGHT_ROOT` and `EMA_CHROME_PATH` to the existing Playwright tooling directory and Chrome executable. From the Grade 3 root:

```sh
python3 curriculum/tools/build-grade-2-review.py --grade 3 --preserve-generated \
  --playwright "$EMA_PLAYWRIGHT_ROOT" --chrome "$EMA_CHROME_PATH"
bash scripts/grade3-review.sh stop
bash scripts/grade3-review.sh start
# In a separate terminal
bash scripts/grade3-review.sh health
node frontend/tests/browser/grade3-mathematics.mjs
```

The builder defaults to Grade 2 for existing callers. Preserve the private Grade 3 pack across restarts. After updating an authored unit, pass its slug with `--reprint` when preserving generated PDFs.
