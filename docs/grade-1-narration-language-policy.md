# Grade 1 subject narration review

The owner approved OmniVoice for classroom use with the Peshawari Pashto configuration. The [integration checkpoint](grade-1-omnivoice-integration-checkpoint.md) records current local availability and release requirements.


Historical checkpoint. The [Peshawari Pashto continuation checkpoint](peshawari-pashto-continuation-checkpoint.md) records the Mangal retirement and the current private review.

The canonical subject policy is `backend/cmd/api/narration-policy.json`. The backend enforces it on registration, catalog and media delivery. The classroom reads the allowed locales from the unit response. Written English and Pashto still switch independently. In English and Urdu, the narration locale stays fixed when the written presentation changes. In bilingual narration courses a learner can select English or Pashto, and the section and narrator preference behavior is retained. Computer Science inherits its policy from the same registry.

The Grade 1 bundle has 166 topics and 260 required topic-language combinations before narrator variants. Each required combination has a row in the local queue. The queue tracks 426 narrator jobs with two English and two Urdu profiles and one experimental Pashto profile. Arabic guidance is a separate manual recitation queue.

| Subject | English topics / recordings in review | Pashto topics / experimental recordings | Urdu topics / experimental excerpts |
| --- | ---: | ---: | ---: |
| Mathematics | 35 / 70 | 35 / 1 | — |
| English | 45 / 68 | — | — |
| Science | 23 / 46 | 23 / 2 | — |
| Urdu | — | — | 27 / 16 |
| Pakistan Studies | 16 / 32 | 16 / 0 | — |
| Islamiyat | 20 / 22 | 20 / 0 | — |
| Total | 139 / 238 | 94 / 3 | 27 / 16 |

The eligible English batch generated 230 recordings with Bella and Adam and retained eight previously validated English recordings. All 238 were imported into a fresh private review database. The 40 held English recordings comprise 26 quality holds and 14 mixed-script holds. All 91 unfilled Pashto recordings are on hold. The three existing experimental Pashto recordings remain private. Sixteen Urdu recordings cover eight topic excerpts. There are 38 Urdu narrator jobs without even an excerpt, and all 54 still require full Urdu lesson sources and review for full-course narration. No Arabic speech was synthesized. Seven Islamiyat topics containing Arabic text are flagged for separate recitation review. The classroom retains the Arabic text and directs learners to qualified adult guidance. The first Islamiyat unit has held audio; later units play explanatory recordings after normal progression.

The 126 previously queued jobs that no longer meet policy comprise 45 English-course Pashto jobs and 81 English/Pashto jobs for Urdu. The reconciliation tool records these exclusions and keeps any inactive files outside the active catalog. The current manifests had zero obsolete generated tracks to remove. The English rendering fingerprint and waveform settings are preserved. The generator skips locales excluded by policy and never synthesizes recitation.

## Urdu feasibility

The independent Narration Lab generated two Urdu Piper trials on the Intel Mac. Fasih is a male preset trained on Urdu recordings. The model card identifies its earlier Hindi initialization, followed by Urdu adaptation and later Urdu recordings. Aegis is a female Urdu adaptation. Both downloaded configs explicitly select the Urdu `ur` eSpeak phonemizer. Urdu text, rather than a different language voice, was passed to both. Neither preset has received independent Pakistani Urdu educator approval or distribution clearance. [Fasih pinned model card](https://huggingface.co/IhorShevchuk/piper-voice-ur-fasih/blob/34436ca6cd529d3a49a80fb09d5cc2430475c0d8/README.md) · [Aegis pinned model card](https://huggingface.co/mahwizzzz/piper-voice-ur-aegis-female/blob/96f25cc4b43a7f0aec4c7574ea5dd8b2abea1161/README.md)

Each model card carries an MIT licence marker. Fasih identifies its Urdu speaker and contributor permission. Aegis leaves data provenance and data licensing unverified in its own card. Verify source/speaker and output rights before wider use. Meta's Urdu-script MMS option is a separate noncommercial research candidate and was not used for these recordings. [Meta Urdu checkpoint](https://huggingface.co/facebook/mms-tts-urd-script_arabic)

The eight paired trials cover classroom directions, alphabet, individual letter sounds and vowel marks, aspirated letter combinations, vocabulary, sentences, and two story levels. They use existing Urdu target passages checked against both written presentations. These are excerpts, not translated lecture scripts. The classroom labels them and does not offer whole-lecture playback from excerpt coverage. Both ran on the existing Intel Mac CPU at a 0.85× synthesis speed. The newest vowel-mark and aspiration samples range from 1.90 to 2.72 seconds. The review should check individual letter names and sounds, contextual vowels, Urdu prosody, clarity and primary-school pace. The independent [Urdu comparison](http://127.0.0.1:8766/urdu-review.html) preserves the original excerpts beside each clip.

## Exact model versions

| Voice | Model and runtime | Rights |
| --- | --- | --- |
| Bella and Adam | Kokoro-82M v1.0, FP32 ONNX release `model-files-v1.0`, US English `af_bella` and `am_adam`, CPU with ONNX Runtime and eSpeak NG. English synthesis retained its 0.75× pace. The manifest model fingerprint is `1be3dd826c72d22d97376b8539c90ea1890bee11eaac67bc51b59f6ee5f4b11b`. | Apache-2.0 model. The publisher's model card states no separate noncommercial restriction. Retain applicable notices and clear any independent source and voice rights before public distribution. [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M) and [ONNX release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). |
| Mangal Paktika | Hussainm10 MB-iSTFT-VITS2 `G_314000`, release v1.0.0, profile `mangal-v1`, Pashto script (`ps`), one male Mangal, Paktika speaker. The Lab runs its adapted PyTorch worker on CPU. Manifest model fingerprint `0a83ffa8edeed033975f5d84a69f19b1d2585cbca99366d946049661f99cf149`. | The publisher describes weights and samples as research and educational use. Distribution of new outputs remains unconfirmed. [Model release](https://github.com/Hussainm10/Pashto-Text-to-Speech/releases/tag/v1.0.0). |
| Urdu Fasih | Male, `ur_PK-fasih-medium-model.onnx`, v2, upstream revision `34436ca6cd529d3a49a80fb09d5cc2430475c0d8`. Model SHA-256 `dd90575d8729222b1a90b3fc7137118588f7e3c89c41e4b88dfc8e4194313522`. | MIT model marker, private evaluation while output rights and pronunciation are reviewed. |
| Urdu Aegis | Female, `ur_PK-aegis_female-medium.onnx`, upstream revision `96f25cc4b43a7f0aec4c7574ea5dd8b2abea1161`. Model SHA-256 `3ec306035cfd0bbc22342fee5890450708a16dd231809522731678aa583c961f`. | MIT model marker, private evaluation. Training provenance and output rights remain unconfirmed. |

Both Urdu presets use Piper ONNX CPU inference with the eSpeak NG `ur` language data. The pilots ran on the existing Intel Mac without a GPU or paid service. Minimum RAM and cross-platform performance have yet to be measured. Pilot excerpts verify technical playback and source association. Educator listening is still needed to judge sound contrasts, connected speech, pace and natural Pakistani Urdu delivery. Full Urdu explanations remain on hold pending complete Urdu-source lesson notes.

## Local review and repeatability

The isolated classroom is [Grade 1 language review](http://127.0.0.1:5191/grades/1). Source notes, exams, worksheet files and progression remain in the shared V2 architecture. Previous populated profiles were not used for the new import.

From the V2 worktree, the assembly command is:

```sh
base=output/local/grade1-review
out=output/local/grade1-language-review
python3 narration/reconcile.py "$base/import.json" "$base" "$out" \
  --manifest "$base/tracks.json" \
  --manifest output/local/grade1-acceptance/english-tracks.json \
  --previous-queue output/local/grade1-acceptance/classifications.json \
  --urdu-lab ../../Narration-Lab
```

The resulting files are under `output/local/grade1-language-review`, including the source-matched manifest, required queue, excluded jobs, and manual Arabic holds. Use the existing dev launcher with the local `import.json`, merged `tracks.json` and a fresh profile. The manifest, recordings and model weights stay outside Git.

## Acceptance checks

The imported bundle matches the corrected Grade 1 review bundle after removing the Urdu narration-only excerpts. The asset directory still contains 1,008 PDFs. The 257 audio files passed source association, audio hash, file size and full-file decoding checks. The maximum difference between decoded duration and the manifest was 0.001 seconds. English records all share the same Kokoro model fingerprint. Full-file decoding confirms stream integrity. Word-for-word rendition and classroom intelligibility still need educator listening.

Chromium played recordings in all six subjects at 390 px and 1440 px. The tests covered section selection, narration language, the exact media URL, narrator preferences, speed, pause, seeking, restart, mute, complete-lecture transitions in Science, experimental Pashto playback, unchanged learner progress during playback, and locked-unit access. The 30 frontend tests, lint, production build, Go tests, Go vet and disposable MySQL integration checks passed. Disposable integration checks verified that experimental recordings stay hidden when private review is disabled.
