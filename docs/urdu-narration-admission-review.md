# Pakistani Urdu narration admission review

Fasih v2 generated **five private evaluation recordings** on the existing Intel Mac. The panel contains three exact non-religious excerpts from the Grade 3 Urdu lessons and two short number-normalisation diagnostic clips. Audio, source hashes and the per-clip measurements remain local. The Grade 3 classroom catalogue and the existing Grade 1–2 databases were untouched. [New Grade 3 Urdu samples](http://127.0.0.1:8766/samples/urdu-grade3-review/index.html) · [Existing Grade 1 Urdu samples](http://127.0.0.1:8766/urdu-review.html)

## Model and release gates

| Candidate | Compatibility and evidence | Remaining hold |
| --- | --- | --- |
| **Fasih v2** | Offline Piper ONNX on Intel CPU. The model and configuration are pinned to revision `34436ca6cd529d3a49a80fb09d5cc2430475c0d8`, `ur_PK`, eSpeak `ur`, 22,050 Hz. Local model SHA-256 is `dd90575d8729222b1a90b3fc7137118588f7e3c89c41e4b88dfc8e4194313522`. MIT model marker and recorded contributor permission support this private evaluation. [Pinned Fasih card](https://huggingface.co/IhorShevchuk/piper-voice-ur-fasih/blob/34436ca6cd529d3a49a80fb09d5cc2430475c0d8/README.md) | **Technical preprocessing** for numerals and context-sensitive reading aloud. **Pronunciation and native-language review** of actual classroom speech. **Production rights** for the intended use and distribution, including the underlying voice and attribution. |
| **Aegis** | Local female Piper model already has eight experimental excerpt recordings. The pinned card describes a Fasih fine-tune and points to a separate article describing OmniVoice-generated voice-clone material. The repository does not reconcile these accounts or document data licence and corpus. [Pinned Aegis card](https://huggingface.co/mahwizzzz/piper-voice-ur-aegis-female/blob/96f25cc4b43a7f0aec4c7574ea5dd8b2abea1161/README.md) · [Distillation description](https://huggingface.co/blog/mahwizzzz/distilling-omnivoice-into-aegis) | **Model, training-data and speaker rights** for intended use, including the terms of any teacher-generated dataset. **Native-language review.** Existing recordings remain private. No new Aegis files were generated. |
| **OmniVoice** | The local runtime language registry includes Urdu `ur`. EMA's validated adapter and waveform result are specific to Northern/Peshawari Pashto `pbu`, including Pashto-specific preprocessing and the approved inference parameters. The upstream weights are CC BY-NC. [OmniVoice card](https://huggingface.co/k2-fsa/OmniVoice#license) | **Configuration and quality** for a separate Pakistani Urdu profile; a generic runtime language ID cannot establish an approved voice. **Licence and speaker consent** for intended output use before use outside an eligible private evaluation. Existing Pashto approval does not extend to Urdu. |
| **Other current candidates** | The official Piper catalogue offers Fasih v2, already installed. Other package listings or Urdu service demonstrations are leads, with no verified local EMA profile. [Official Piper Fasih card](https://huggingface.co/rhasspy/piper-voices/blob/main/ur/ur_PK/fasih/medium/MODEL_CARD) | **Compatibility, dialect quality and rights** remain unverified. No additional checkpoints or services were installed for this test. |

## Reproduced numeral omission and verified workaround

The existing Fasih phonemizer produced **zero phonemes** for standalone Urdu digit strings `۲۵` and `۳`. In the short diagnostic it silently omitted both numeric values. A source-preserving render draft that uses `پچیس` and `تین` produced corresponding number phonemes. This comparison passed waveform validation and browser playback for both inputs. The raw version is intentionally included as a failed-language diagnostic. Equal clip durations did not establish completeness.

The workaround for the test is to keep displayed text and its hash unchanged, build a separate Unicode NFC speech input with contextual spoken forms, and hash that input and the model configuration separately. Do not automatically render unknown digit-bearing sources. In particular, the Grade 3 writing lesson teaches the difference between words and digits, so replacing each glyph string just with its cardinal name could obscure what the screen displays. A teacher can approve phrasing such as identifying the glyphs separately when the lesson is teaching the written form. The Grade 3 source audit found three digit tokens in that writing lesson. Grade 2 includes a counting practice table and an illustrative address. The former pairs digits with spoken names, and the latter needs contextual reading rather than removal.

## What passed and what remains

Three source-matched excerpts cover school vocabulary, dictation and words with aspiration, and a story-retell exercise. The two normalisation clips use a separate diagnostic sentence. Together they are **70.404 seconds and 566,812 MP3 bytes**. Fasih inference took **11.476 seconds** at the established 0.85 speed setting. FFmpeg decoded all five streams. Peak levels were between −7.8 and −6.9 dBFS, and no clip had a silence of at least 1.5 seconds below −45 dBFS. The loopback Lab frontend served matching SHA-256 bytes, returned HTTP 206 for media ranges, displayed RTL text and played every clip in Chromium at 390 pixels. This verifies delivery and basic stream health. The phoneme inspection verifies the numeric omission specifically. Complete spoken-text accuracy, fluency, natural pacing, narration of orthographic examples, and classroom pronunciation still require a qualified Pakistani Urdu educator to listen against both source and speech input.

The current Grade 1 library has 16 experimental excerpts across eight topics. Its longer Urdu readings still need complete source blocks and educator checks. The Grade 2 and Grade 3 queues contain **20 and 29** Urdu source passages respectively on experimental voice hold. Keep generated evaluation rows distinct from classroom registrations and review approvals. None of the five new clips were published, registered as course narration or included in Git. Resume from the loopback-only manifest under `Narration-Lab/samples/urdu-grade3-review/`, retaining the existing source and audio fingerprints. Run a held-out listening check and obtain the applicable rights decision before bulk rendering or production registration. Religious narration and recitation remain under their separate existing holds.

## Repeatable private benchmark

The checked-in `narration/urdu_speech.py` preflight rejects numeral phrases without explicit Urdu readings, including dates, decimals and signed quantities. It rejects stale overrides, mixed-script output and unresolved digits. Keep equivalent readings per phrase or prepare separate segments when the same digits are read differently. The helper creates a draft and hashes only. It does not modify the lesson, synthesize, register or approve audio.

| Clip | Exact source SHA-256 | Exact speech input SHA-256 |
| --- | --- | --- |
| Vocabulary | `5a404badb22a4846f86cd79f66e4abadbc7723b539d5f86117b9c1d97f7fa1f3` | `eb5a55372f5dd8b757fdb9365f28ed3d6cdb698a1c9b470c2922bb153157a01c` |
| Dictation | `87a079158a599de1f27787372276165b8d13634fd64633447ee7c59f6489a88a` | `b0848ad88874a76b5965d995d9a08db807bae36cf0344a743429d2de5b0f565e` |
| Retell | `ee2bf412b0de7b87cebc610b039fa463d119d7e4324732accb1a10e99f01b61f` | `08a53ccbb480643dbc78ad87631de4903a1d1d847e0d70939cedddc201313d31` |
| Numerals, raw negative control | `3094371a96c14f09eb0b459235bca1b6c403fa9b9492ad6ad5ba72fe68a0a5fa` | `3094371a96c14f09eb0b459235bca1b6c403fa9b9492ad6ad5ba72fe68a0a5fa` |
| Numerals, spoken expansion | `3094371a96c14f09eb0b459235bca1b6c403fa9b9492ad6ad5ba72fe68a0a5fa` | `95f5d74258fd840cf7c584e6ce32ba4598dddfd5f1d0e0f6cd15e271cc71df11` |

For the three excerpts the source hash covers the whole Urdu lesson body. The speech input hash covers the selected first paragraph. The two diagnostic rows use the same isolated Urdu source sentence. The Lab's local `catalog.json` records each distinct excerpt, model/configuration and audio SHA-256 alongside the decode and duration evidence.

Run the first two commands from the Grade 3 worktree and the remaining commands from the existing Narration Lab. The raw negative control is deliberately run only inside the local benchmark fixture. All other clips use the preflight. The repeat run uses the existing output when its source, speech input, configuration and media fingerprints match.

```sh
python3 -m unittest discover -s narration -p 'test_urdu_speech.py'
export EMA_URDU_REVIEW_WORKTREE="$PWD"
# Change to the existing Narration-Lab directory.
PYTHONPATH="scripts:$EMA_URDU_REVIEW_WORKTREE/narration" .venv/bin/python \
  samples/urdu-grade3-review/render-local.py \
  "$EMA_URDU_REVIEW_WORKTREE/curriculum/grade-3-v2/urdu.json"
node samples/urdu-grade3-review/check-browser.mjs
```
