# Peshawari correction checkpoint

Based on presentation commit `cc2a4daa58dbeef52712536973683f9fc38cd2fb`. The 7 December 2026 owner decision approves the written direction and rejects the narration. Keep the existing classroom and private research separate.

- Open [pronunciation correction](http://127.0.0.1:8766/peshawari-correction.html). Eight diagnostic clips, the historical rejected neural comparison, and the 80-item benchmark are available. Ratings are local and exportable.
- The separate bundle in `output/local/peshawari-correction/import.json` stages 14 revised notes. The other 152 notes and dependent Pashto assets remain open. See [correction and rollout report](peshawari-pronunciation-correction.md).
- No generation process is needed at review time. No native reference or adapted model is currently available. Continue with a native-speaker pass over the benchmark and a source-by-source written conversion.

From the V2 worktree:

```sh
python3 -m unittest discover -s narration -p test_peshawari.py
python3 curriculum/tools/apply-peshawari-notes.py \
  output/local/peshawari-pashto/import.json output/local/peshawari-correction/import.json
../../Narration-Lab/.venv/bin/python narration/peshawari_diagnostics.py
bash scripts/ema-demo.sh lab-start
```

Use a fresh profile for review imports. The 5194 notes review uses `grade1-pashto-notes-review`, port 8194 for the API, `output/local/grade1-review` for existing assets, and `output/local/peshawari-pashto/tracks.json` for approved private English and experimental Urdu metadata.

Verification completed on 7 December 2026. Speech frontend unit tests and disposable MySQL integration passed. Chromium at 390 and 1440 px decoded all eight new clips and exercised ratings, reload persistence, export, held-out filtering and the rejected archive. The local bundle comparison confirmed that only 14 Pashto note bodies differ. The [separate notes review](http://127.0.0.1:5194/grades/1) passed API health. Run `git log -1 --format=%H -- docs/peshawari-correction-checkpoint.md` for the Git checkpoint.
