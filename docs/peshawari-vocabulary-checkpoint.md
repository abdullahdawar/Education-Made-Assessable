# Peshawari vocabulary checkpoint

This review starts from `db8949843f98395ef8c188b93a0e1b2ced9f7675` on `feature/presentation-readiness`. Owner decisions are recorded in the [approval and licensing record](peshawari-vocabulary-review.md). Peshawari dialect and the tested OmniVoice engine are approved. Child-facing phrasing is pending review. Rejected voices remain retired.

The [Lab review](http://127.0.0.1:8766/peshawari-vocabulary.html) uses ten [sample revisions](peshawari-vocabulary-samples.json). Review notes and decisions remain in the local browser and can be exported. The private sample WAVs and model weights stay outside Git. Source curricula, PDFs, assessments, activities, narration profiles for English or Urdu, and classroom databases remain untouched.

From the V2 worktree:

```sh
bash scripts/ema-demo.sh lab-start
cp docs/peshawari-vocabulary-samples.json ../../Narration-Lab/configuration/peshawari-vocabulary-samples.json
cp docs/peshawari-pashto-terminology-glossary.json ../../Narration-Lab/configuration/peshawari-glossary.json
../../Narration-Lab/.venv/bin/python narration/omnivoice_trial.py --vocabulary
```

The vocabulary flag accepts only the fixed review set. It verifies the weights and skips valid source-and-audio hashes. Keep a single renderer writing the manifest. The audio metadata is in the Lab's `configuration/peshawari-vocabulary-audio.json`. A changed passage needs a fresh audio hash. Next, use the Lab to review the wording. Apply approved phrasing by unit to the lesson text and dependent teaching assets before a classroom release review.

All ten private WAVs are ready. Each file passed a full decode and matched the displayed text hash, audio hash, 24 kHz mono format and approved settings. During editorial review the introduction prompt was adjusted to keep sharing optional, and only that clip needed a second render. Chromium at 390 and 1440 px played all ten clips and verified RTL, subject filtering, saved feedback and export. The main classroom still serves Bella and Adam, and the Urdu Lab responds. Use `git log -1 --format=%H -- docs/peshawari-vocabulary-checkpoint.md` for this checkpoint.
