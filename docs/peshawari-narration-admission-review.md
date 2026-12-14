# Peshawari Pashto narration admission review

The original Grade 1 admission limit described below has been superseded for local experimental review. The [grade-aware workflow](omnivoice-grade-1-6-review.md) records current queue counts, admission rules and licensing.

## Verified Grade 1 profile

All 79 Grade 1 OmniVoice manifest entries share one configuration and model fingerprint. Their durations total 1,800.44 seconds and their MP3s total 14,460,500 bytes. Grade 1 source records were read without changes.

| Component | Recovered setting |
| --- | --- |
| Local adapter | `narration/omnivoice.py`, provider `omnivoice-pbu`, auto voice generation. No reference audio, speaker clone, saved embedding or reference text. |
| CLI build | `a650381a67905fd6ad08b323ed026b042a07b623` |
| GGUF weights revision | `017094167b5c9ed565a5076ac9b3b93c5ecf5c73`. Model and tokenizer both Q8_0. Adapter checks the two pinned SHA-256 digests before inference. |
| Inference | Northern Pashto (`pbu`), CPU, seed 721, 32 steps |
| Preparation | NFC, Urdu/Pashto-script validation, conservative number and equation expansion, sentence boundaries, checked sentence WAV cache |
| Audio | 24 kHz mono 16-bit PCM, one sixth of a second between sentences and 64 kbps MP3. WAV duration, RMS and clipping checks, MP3 decode, audio and source SHA-256 checks. |
| Recorded hash values | Config `b1465b0e5aa9245f7e32a7c432512c3e826e7534564c4b9e7a2fa1f385e34a70`. Model `7d132da0843822cf85fcf95e9f78d8cf746c2bdf48bc477a1d2c0bfa90106836`. Grade 1 speech frontend `4234bfc0a0c2f2e7ed7f8ccc9820654abfc5ca80bbae1c688c0732f3036d7dee`. |

The Grade 1 launcher uses an explicit allowlist keyed by subject, unit and section with the exact lesson source hash. Rendering writes private assets and saves entries incrementally. The isolated classroom importer validates that the lesson and source hash still match, registers the audio and serves it under learner progression checks. The loopback review flag permits access to non-published audio for review. Keep public publication separate. [Grade 1 approved configuration and validation](grade-1-omnivoice-integration-checkpoint.md) · [Generation and importer guide](narration-generation-guide.md)

## Reasons Grades 2 and 3 are not admitted

| Category | Current boundary and specific treatment |
| --- | --- |
| Technical incompatibility | The renderer does work with some later-grade text, but the normalizer handles numeric glyphs only through 20 and rejects decimals, grouped numbers, mixed-script words, presentation forms and unresolved operators. Preserve lesson text and use reviewed spoken equivalents, with hashes binding both source and speech text. Expand supported syntax only with systematic tests and native-language review. |
| Outdated configuration or superseded restriction | The Mangal/Paktika rejection applies to the rejected engine and fingerprints. It is separate from the Grade 1-only admission code in `narration/generate.py`. The grade comparison explicitly blocks Grade 2 and 3 even if an exact hash could otherwise match. It is a scope boundary inherited from the approved Grade 1 batch. It can be replaced with grade-aware, reviewed, source-matched admission rather than allowing arbitrary grade requests. Higher-grade classroom admission still needs a reviewed queue. |
| Pronunciation or dialect | Northern Pashto capability is established. Loanwords, large numbers, natural rhythm, educational terms and Peshawari pronunciation need listening evidence on new grade material. A valid MP3 or accepted script does not settle this. |
| Native-language review | No Grade 2 or 3 full-lesson hash allowlist from a qualified reviewer was found. Preserve the normalization status on scripts that parse cleanly too. Record reviewer, exact source hash, intended spoken rendering, and decisions about pronunciation. |
| Model or recording licensing | The converted GGUF is CC BY-NC 4.0, and the upstream distinguishes software terms from non-commercial weights. Local non-commercial evaluation uses the existing no-reference profile. Commercial use and broader production distribution require an appropriate model and recording-rights decision. No third-party voice clip was used. [GGUF model terms](https://huggingface.co/Serveurperso/OmniVoice-GGUF#license) · [Upstream model terms](https://huggingface.co/k2-fsa/OmniVoice#license) |
| Religious-content review | Keep Grade 1’s 15 Islamiyat exceptions, Grade 2’s religious wording and two Arabic recitation blocks, and Grade 3’s religious wording on their existing independent holds. Grade 2 Pakistan Studies `repair-and-fairness/model` includes the numeric citation ۳۲۳۱. Treat this as both a preprocessing and exact citation wording question, with a verified spoken treatment before rendering. No religious text was used for the new evaluation. |

### Preflight by grade

The prepared Grade 2 queue has 84 Pashto scripts on normalization review, 14 Pashto Islamiyat scripts on religious wording review and two separate Arabic recitation blocks. Of the 84 normalization-review scripts, 83 pass the strict frontend; the Pakistan Studies citation above fails.

The prepared Grade 3 queue has 76 Pashto scripts on normalization review and 25 Pashto Islamiyat scripts on religious wording review. Of the 76 normalization-review scripts, 73 pass the strict frontend; three Mathematics entries need edits to the spoken representation.

| Grade 3 unit and topic | Rejected input | Review required |
| --- | --- | --- |
| `money-and-change/read-prices` | Written decimal | Spell the amount in the intended currency language and bind the approved text to the original lesson hash. |
| `clocks-timetables-intervals/calendar-jumps` | Year ۲۰۲۵ | Agree the natural spoken year with a native educator. |
| `data-investigations/topic-3` | Mixed script | Agree spoken wording for the Latin-script terms before approval. |

The religious subset was audited separately. Grade 2 Islamiyat has ten Pashto inputs that fail the current frontend’s number limit. Four Grade 3 Islamiyat inputs fail its presentation-form/control checks. A technical pass does not clear a religious hold.

## Private representative evaluation

The comparison uses the first two prepared sentences of one Grade 3 lesson each in Mathematics, Science and Pakistan Studies. Each excerpt is distinct from its full lesson and has both an excerpt SHA-256 and original lesson SHA-256. Output stays in the private [Narration Lab evaluation](http://127.0.0.1:8766/samples/grade3-pashto-evaluation/index.html). These assets are not classroom recordings and do not change the production queue. Compare them for word stress, numbers, subject terminology, silence, duplicated or missing text and overall pacing. Approval must be recorded by the appropriately qualified reviewer.

The Mathematics preview `read-and-build` rendered 7.0867 seconds, 57,452 bytes, in 152.65 seconds of elapsed serial generation. The Lab’s loopback HTML and MP3 played in Chromium, with advancing playback time and decoded duration checked against the manifest. Science and Pakistan Studies follow on the same one-worker, cached path. The local manifest records the number actually available as rendering progresses.

To reproduce this bounded review from the Grade 3 worktree, set `EMA_NARRATION_LAB` to the independent Lab directory and run the evaluator from its established virtual environment. Use one evaluator at a time.

```sh
"$EMA_NARRATION_LAB/.venv/bin/python" narration/peshawari_excerpt_review.py \
  --lab "$EMA_NARRATION_LAB"
```

Use `--subject mathematics`, `--subject science` or `--subject pakistan-studies` to repeat one excerpt. The evaluator verifies the pinned runtime and assets, reuses validated sentence WAVs, writes the Lab index after each completed excerpt, and records the generated audio digest. It has no connection to the classroom database or source-admission logic.

All three private excerpts passed full-file decoding, served-hash comparison and Chromium playback. The three excerpts total 21.27 audio seconds and 172,356 bytes. The pinned CPU CLI took 440.78 logged seconds across the three excerpts. The full lesson scripts still await qualified native approval and separate admission.

The three blocked Grade 3 Mathematics passages now have private, source-hashed speech drafts for decimal prices, calendar years and chart labels. All pass strict preprocessing. They remain held pending comparison with the written lesson and native review. [Speech drafts](http://127.0.0.1:8766/samples/grade3-pashto-normalization-review/index.html)
