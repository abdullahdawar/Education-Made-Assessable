# Grade 1 narration checkpoint

Historical checkpoint. The [Peshawari Pashto continuation checkpoint](peshawari-pashto-continuation-checkpoint.md) records the Mangal retirement and the current private review.

Branch `feature/complete-grade-1-v2`. The policy and verification checkpoint is the Git commit containing this file. Its parent is `bb7e40a`, the corrected cumulative-examination checkpoint. Run `git log -1 --format='%H %s' -- docs/grade-1-narration-checkpoint.md` for the exact checkpoint commit.

The private review is at [Grade 1](http://127.0.0.1:5191/grades/1). The independent comparison is at [Narration Lab](http://127.0.0.1:8766/urdu-review.html). The active classroom profile is `grade1-narration-final-review`, with its frontend on 5191 and API on 8191. An earlier private review at 5189 was preserved. Audio generation has finished. Keep the source bundles, queue, manifests, PDFs, recordings, and weights in their local directories.

| Checkpoint operation | Result |
| --- | --- |
| Recovered English generation | 230 new and eight reused English MP3s. Zero eligible English jobs pending. |
| Recovered Pashto review | Three existing experimental MP3s. 91 pending jobs held. |
| Recovered and extended Urdu pilot | Twelve reused excerpts and four new excerpts for vowel marks and aspirated letters. 16 excerpts across eight topics. 38 jobs lack an excerpt and all 54 full-lesson jobs are held. |
| Reconciled policy and manifests | 260 required topic-language combinations. 399 baseline narrator jobs with one Urdu voice, 426 jobs with both Urdu candidates. Seven separate Arabic guidance holds. |
| Validated and imported | 257 source-matched recordings checked against their recorded hashes, decoded and loaded into a fresh private database. No unresolved render or decode failures. English duration range 4.46 to 100.62 seconds. |
| Held English | 26 quality holds and 14 mixed-script holds. |
| Coursework preserved | 63 units, 166 topics, 64 activities, 1,008 PDFs, 189 unit assessments and 12 corrected cumulative exams. |

The protected audio catalog enforces progression and the private-review flag. Keep full-course Pashto and Urdu synthesis paused. Next, collect Pakistani Urdu listening feedback on vowel marks, aspiration, word joining, pacing and intonation. Select a preset only after educator review and rights verification. Prepare complete Urdu lesson scripts from approved coursework. Keep the 40 English holds closed until the relevant source and pronunciation issues are resolved. Arabic recitation requires a separate, verified recording or guided reading.

## Continuation commands

Run from the V2 worktree. The English resume script reads the eligibility-filtered bundle and reuses matching recordings. Keep that bundle intact so held lessons stay outside generation.

```sh
base=output/local/grade1-review
out=output/local/grade1-language-review
lab=../../Narration-Lab

# Resume English only if eligible jobs have been added or an eligible asset must be recovered.
sh output/local/grade1-acceptance/resume.sh

# Reuse the Urdu pilot catalog and render only missing or changed excerpts if needed.
"$lab/.venv/bin/python" "$lab/scripts/urdu_piper.py" "$base/import.json"

python3 narration/reconcile.py "$base/import.json" "$base" "$out" \
  --manifest "$base/tracks.json" \
  --manifest output/local/grade1-acceptance/english-tracks.json \
  --previous-queue output/local/grade1-acceptance/classifications.json \
  --urdu-lab "$lab"
"$lab/.venv/bin/python" narration/generate.py "$out/import.json" \
  --lab "$lab" --assets "$base" --manifest "$out/tracks.json" --validate-only

# Use an unused profile and ports when reimporting.
EMA_DEV_PROFILE=grade1-narration-next EMA_WEB_PORT=5192 EMA_API_PORT=8192 \
VITE_EMA_GRADE1_REVIEW=1 EMA_ASSETS="$PWD/$base" EMA_BUNDLE="$PWD/$out/import.json" \
EMA_NARRATION_MANIFEST="$PWD/$out/tracks.json" EMA_EXPERIMENTAL_NARRATION=1 \
  bash scripts/dev.sh start

(cd "$lab" && .venv/bin/python scripts/serve_lab.py)
```

See the [narration language-policy report](grade-1-narration-language-policy.md) for model provenance and subject coverage.
