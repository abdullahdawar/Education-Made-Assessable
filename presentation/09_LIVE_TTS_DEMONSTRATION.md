# Live speech generation · 7–10 minutes

Run from the EMA application folder and begin with the [actual Counting lecture](http://127.0.0.1:5193/units/23#lessons). To regenerate that source privately, replace `--text '…'` with `--counting`.

```sh
lab=../../Narration-Lab
"$lab/.venv/bin/python" scripts/tts_demo.py --voice af_bella --text "The sum of five and three is eight."
"$lab/.venv/bin/python" scripts/tts_demo.py --voice am_adam --text "The sum of five and three is eight."
```

Replace the sentence in **both** commands with an unseen English sentence from the colleague. The VS Code **Generate demo narration** task accepts text and a voice separately. The terminal shows source, normalized input, model/voice and measured duration, elapsed synthesis and process memory. Play the printed file with `afplay "/absolute/path/from/terminal/64.mp3"`. Each run has a new directory in `output/local/presentation/tts`.

A prerecorded backup of each voice is stored in `output/local/presentation/backup`. Identify it as prerecorded. Return to Counting for classroom playback and explain the source hash and metadata association. Open both private Lab reviews for research limitations.
