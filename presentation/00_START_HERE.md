# Meeting quick reference

1. Open the existing workspace with `code ../../EMA.code-workspace README.md` from this worktree. Run **Start platform and Lab** or `bash scripts/ema-demo.sh start`. Services can also be started after a restart using this command.
2. Confirm `bash scripts/ema-demo.sh health` and `bash scripts/ema-demo.sh db-check`. Use **Open fresh learner** for the tour and **Open unlock learner** for the assessment. To reset, close the corresponding demo Chrome window, then run `node scripts/demo-learners.mjs fresh reset` or `node scripts/demo-learners.mjs one-test reset`.
3. Follow the [classroom tour](02_LOCAL_DEMO_GUIDE.md), [source walkthrough](03_CODE_WALKTHROUGH.md), and [live narration](09_LIVE_TTS_DEMONSTRATION.md). Keep the [word-for-word meeting script](13_MEETING_SCRIPT.md) open.

| Service | Local address |
| --- | --- |
| Homepage | [5193](http://127.0.0.1:5193/) |
| Grade 1 | [Grade 1 classroom](http://127.0.0.1:5193/grades/1) |
| Math / Counting | [Course](http://127.0.0.1:5193/courses/3) / [Counting](http://127.0.0.1:5193/units/23#lessons) |
| English | [Course](http://127.0.0.1:5193/courses/1) |
| Science | [Course](http://127.0.0.1:5193/courses/5) |
| Urdu | [Course](http://127.0.0.1:5193/courses/6) |
| Pakistan Studies | [Course](http://127.0.0.1:5193/courses/4) |
| Islamiyat | [Course](http://127.0.0.1:5193/courses/2) |
| Go API and health | [Grades](http://127.0.0.1:8193/api/v2/grades) / [Health](http://127.0.0.1:8193/api/health) |
| Narration Lab | [Home](http://127.0.0.1:8766/) / [Urdu](http://127.0.0.1:8766/urdu-review.html) / [Peshawari](http://127.0.0.1:8766/peshawari-review.html) |

Grade 1 has 6 subjects, 63 units, 166 topics, 64 activities, 1,008 PDFs, 189 unit assessments and 12 cumulative exams. Private review carries 238 English recordings and 16 Urdu excerpts. The Peshawari direction is approved, and the draft rollout and voice research are separate work.

Use [status and troubleshooting](14_TROUBLESHOOTING.md) if needed. Stop with `bash scripts/ema-demo.sh stop`. The independently running Lab remains available when reused.
