# Peshawari Pashto continuation checkpoint

Base checkpoint `022067f8df9d80e0e5d40d0e65557c101e768dc5` on `feature/complete-grade-1-v2`. Run `git log -1 --format=%H -- docs/peshawari-pashto-continuation-checkpoint.md` to identify the commit containing this review.

- Retirement and archival complete. Three Grade 1 clips verified against their original hashes and copied to the independent Narration Lab under `archive/mangal-paktika`. Historical lab recordings, model and evaluation files are retained. The active application and generator reject the retired profile. All 94 Grade 1 Pashto jobs await a replacement.
- Source inventory complete for 166 lessons. First-pass terminology and 14 draft comparisons across all six subjects are ready for native-speaker review. Live text, PDF, assessment and interactive assets remain from the base checkpoint.
- Eight eSpeak NG Yusufzai diagnostic clips and one quantized PakhtoVoice Orpheus research clip are verified in the Lab. The neural sample shares the exact revised Science source with the matching diagnostic. Research recordings, weights and original Mangal assets remain external. Generation has stopped. Curriculum application and batch speech generation require the approval checkpoint.

## Private review and recovery

- Classroom profile `grade1-peshawari-review` at [Grade 1](http://127.0.0.1:5191/grades/1). Its fresh isolated database imports 238 English tracks and 16 experimental Urdu excerpts. The previous listeners for earlier Grade 1 narration profiles were stopped and their databases preserved. The source bundle matches the previous accepted bundle after stripping narration-only Urdu excerpts.
- [Peshawari review lab](http://127.0.0.1:8766/peshawari-review.html) uses `../../Narration-Lab/peshawari-review.{html,js,css}`, the local catalogs, and `samples/peshawari-review`. The Lab stays on loopback. Export browser feedback as JSON for handoff.
- Frontend 30 tests, lint, build, Go tests, vet, and disposable MySQL integration passed. Chromium exercised all six classrooms at 390 px and 1440 px, checking that the retired Pashto audio is absent and English and Urdu playback and progression still work. The Lab browser checks cover 14 source comparisons, RTL columns, glossary, archived and candidate playback, source filtering, speed and feedback export. Lab runtime and the classroom remain active. No generation jobs remain.

Run from the V2 worktree to assemble another isolated review. Start the classroom only with an unused profile and free ports.

```sh
base=output/local/grade1-review
out=output/local/peshawari-pashto
lab=../../Narration-Lab
python3 narration/reconcile.py "$base/import.json" "$base" "$out" \
  --manifest "$base/tracks.json" \
  --manifest output/local/grade1-acceptance/english-tracks.json \
  --previous-queue output/local/grade1-acceptance/classifications.json --urdu-lab "$lab"
EMA_DEV_PROFILE=grade1-peshawari-next EMA_WEB_PORT=5192 EMA_API_PORT=8192 \
VITE_EMA_GRADE1_REVIEW=1 EMA_ASSETS="$PWD/$base" EMA_BUNDLE="$PWD/$out/import.json" \
EMA_NARRATION_MANIFEST="$PWD/$out/tracks.json" EMA_EXPERIMENTAL_NARRATION=1 \
  bash scripts/dev.sh start
```

Lab commands:

```sh
lab=../../Narration-Lab
cp docs/peshawari-pashto-review-passages.json "$lab/configuration/peshawari-review-passages.json"
cp docs/peshawari-pashto-terminology-glossary.json "$lab/configuration/peshawari-glossary.json"
"$lab/.venv/bin/python" "$lab/scripts/espeak_peshawari_review.py"
# The private neural research trial uses the cached Q4_K_S model and SNAC codec.
"$lab/.venv/bin/python" "$lab/scripts/fetch_pakhtovoice.py" --gguf
bash "$lab/scripts/run_pakhtovoice_review.sh" science-02/topic-1
(cd "$lab" && .venv/bin/python scripts/serve_lab.py)
```

Next action is approval of the proposed written register. Then perform individual linguistic review of the remaining 152 lessons and check the glossary against local usage. Use a separate decision for voice approval and rights. Maintain the Peshawari draft and diagnostic assets independently while the classroom retains the current written presentations.
