# Peshawari approval and pronunciation correction

## Decision recorded 7 December 2026

The owner approved the Peshawari written language, vocabulary, dialect and direction for EMA. The owner rejected the audio for fundamental intelligibility and dialect problems. Rejected Mangal and PakhtoVoice audio remains private comparison material. eSpeak Yusufzai remains diagnostic. Use the [approved direction](peshawari-pashto-language-standard.md) and [central glossary](peshawari-pashto-terminology-glossary.json) for written edits. Speech limitations do not change the written source.

Fourteen Pashto notes are staged in a separate review bundle. It applies the existing drafted passages by exact topic and current source match. English, embedded Urdu reading text, exercises, assessment definitions, objectives, source media and existing databases are preserved. The 152 remaining notes, lecture-note PDFs, worksheets, assessments, activities and interface labels still need paired editorial conversion and validation. The original classroom and PDFs are available for comparison. Worksheets and printed mathematics examples need explicit layout and content review before publication of the staged wording.

## What the diagnostics established

Paired eSpeak renders used the same engine revision, Yusufzai locale and speed setting. Arithmetic values, wording and source association were checked before generation. MP3s were fully decoded and registered only in the Lab.

| Input | Raw rendering | Speech-only expansion | Measured durations |
| --- | --- | --- | --- |
| Counters with `۴` | Machine IPA dropped the numeral | IPA contains the Pashto reading of څلور | 5.177 s / 5.602 s |
| `۵ + ۳ = ۸.` | IPA switches to English and Arabic-derived number readings | No English/Arabic switch markers for the expanded line | 5.133 s / 3.490 s |
| `۷ − ۲ = ۵.` | IPA switches to English and Arabic | No English/Arabic switch markers for the expanded line | 5.125 s / 3.601 s |
| `زما غوږ ته غږ راغی.` | Generic eSpeak `ps` emits /ʐ/ | Same source under Yusufzai `ps-x-yusufzai` emits /ɡ/ for both ږ tokens | 2.383 s / 2.408 s |

The pinned Yusufzai preset explicitly changes output for ښ، ږ، څ، ځ and ژ. The word probe retained outputs for retroflex ټ، ډ، ړ، ڼ and tested the distinct written forms ې، ۍ، ئ. Rule-driven IPA can still be wrong for individual vowels, syllables, stress and contextual readings. The field literature describes regional variation. Confirm exact references and pronunciation with Peshawar-area educators before using any lexicon entries. [Khatak and Yusufzai field comparison](https://onlinelibrary.wiley.com/doi/10.1111/1467-968X.12293) · [Pinned eSpeak dialect definition](https://github.com/espeak-ng/espeak-ng/blob/ee9fa7cc4704d683020526f47a9655f14c8d5f4c/espeak-ng-data/lang/ira/ps-x-yusufzai)

All 80 benchmark strings round-tripped exactly through the pinned Orpheus tokenizer with special tokens disabled. The historical rejected neural sample was on script-only Science text, used explicit end-of-speech boundaries, and produced decodable SNAC frames. These observations narrow the failure. Silent loss of Pashto characters at tokenizer ingress and a globally unreadable MP3 container are unsupported explanations for that clip. The checkpoint's synthetic training data, learned pronunciations, sampling/segmentation, quantization and decoder quality remain plausible contributors. This experiment cannot partition them or quantify a full-precision difference. The model card explicitly warns of pronunciation and naturalness limits. Successful decode is separate from intelligibility. [PakhtoVoice model card](https://huggingface.co/TBOGamer22/PakhtoVoice-Orpheus-60H)

`narration/peshawari.py` normalizes speech copies to NFC and preserves Pashto letters, vowel marks and line boundaries. It expands 0–20 using the centralized speech number list, handles verified full addition/subtraction equations, and fails on wrong results, ambiguous signs, mixed Latin/Pashto strings and invisible controls. Arabic/Pashto/Urdu script overlap still requires explicit language spans before wider use. The engine rather than the written curriculum owns rounding, symbols, pauses and substitutions. Missing vowels, context, stress and phoneme overrides still require a verified native lexicon.

## Comparison and decision

| Model | Evidence and next gate |
| --- | --- |
| Mangal Paktika VITS2 | Real Pashto from one Paktika speaker. Dialect mismatch and owner rejection make it unsuitable as EMA's development base. |
| eSpeak NG 1.53.0 Yusufzai | Eight new CPU diagnostics. Useful for testing text-to-phoneme rules and number expansion. Rule/formant voice and machine stress still need human evaluation. |
| PakhtoVoice Orpheus 60H Q4_K_S | Peshawari-labelled synthetic training, source tokenizer passes round-trip, historical output rejected. No phoneme-conditioned input is documented. Full precision and codec effects unisolated. Retained as historical comparison. |
| Pashto Ghag YourTTS | Authentic Pashto training data is reported, but supplied speaker embeddings are missing and the inspected release has no verified regional speaker designation. Runtime preflight blocked. |
| OmniVoice, Higgs TTS 3 | Northern `pbu` or generic `ps` is documented, respectively. Runtime, dialect, consent and deployment rights require separate validation. Neither produced a validated EMA sample. |

The eight matched clips isolate preprocessing and dialect configuration on eSpeak. The existing rejected neural clip remains available separately. The experiment does not claim a corrected native voice, an alternative neural render, a full-precision comparison or consented speaker adaptation. [Pinned model versions, timings and terms](peshawari-pashto-voice-feasibility-report.md)

## Benchmark and dedicated voice route

The [recording and listening script](peshawari-pronunciation-benchmark.json) contains 30 words, 20 everyday sentences, 10 maths, 10 science, five longer passages and five held-out passages. Keep the last five out of training and prompt tuning. Have consenting adult Peshawar-area teachers record the remaining groups. Capture natural classroom speech and separate clean repetitions of sound contrasts. Keep audio, exact transcript, dialect, take, session, signed consent and release permissions separately. Use 48 kHz mono PCM masters in a quiet room, then resample only for the selected architecture. Hold out distinct prompt families and recording sessions. Rate word intelligibility and dropped/repeated words first, then vowels, consonants, regional pronunciation, rhythm, stress, fluency and classroom delivery.

Use a licensed Pashto-capable compact acoustic model with a phoneme-conditioned input and a compatible waveform decoder, ideally starting with a verified adaptation checkpoint. Keep a versioned native pronunciation dictionary and source-hashed speech transformations. Export and benchmark a CPU ONNX build on the Intel Mac. A native teacher recording can serve as the acceptance reference and as classroom fallback when separately authorized. Train and evaluate only with explicit adult consent for voice recreation, data handling and intended output rights.

| Usable recordings | Milestone and planning allocation |
| --- | --- |
| 30 minutes | Human reference and pronunciation coverage audit. Use a short transfer smoke test after approval, with one GPU session reserved. |
| 1 hour | Narrow adaptation pilot for prompts and numbers. Budget one or two GPU sessions based on convergence and held-out errors. |
| 3 hours | First multi-topic adaptation. Budget several GPU sessions for comparisons of input representations and pronunciation errors. |
| 5 hours | Broader Grade 1 vocabulary and connected speech. Budget several sessions plus a second held-out listening round. |
| 10 hours | Broader single-speaker corpus and reliability evaluation on longer lessons. Budget multiple runs with resumable checkpoints and separate CPU export benchmarks. |

Training time, minimum GPU VRAM and total cost remain unmeasured without a selected checkpoint and consenting corpus. Start with a short Linux CUDA run, measure memory and step time, and compute planned hours from target steps and measured steps per second. Total cost includes recording, native review, transcription, storage and GPU time. Free institutional GPU or Colab capacity can reduce compute cost if consent permits the host. Free Colab availability and session limits vary. [Colab FAQ](https://research.google.com/colaboratory/faq.html) · [Prior recording and consent plan](peshawari-pashto-voice-feasibility-report.md)
