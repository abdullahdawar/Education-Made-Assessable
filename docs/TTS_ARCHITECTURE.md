# Text-to-speech architecture

The Grade 1 review registers the approved OmniVoice CPU preset through the existing narration provider and protected asset routes. The pretrained model and EMA’s source hashing, segmentation, audio checks and import workflow are documented in the [OmniVoice integration checkpoint](grade-1-omnivoice-integration-checkpoint.md).


Text-to-speech converts written language to a waveform. Pretrained model parameters are learned numeric weights. EMA runs existing weights and builds the curriculum processing, validation, packaging, registration and playback around them.

```mermaid
flowchart LR
  A[Localized lesson and section ID] --> B[Speech-only normalization and glossary]
  B --> C[eSpeak NG phonemes]
  C --> D[Kokoro token IDs and voice vector]
  D --> E[ONNX Runtime CPU inference and waveform]
  E --> F[WAV and FFmpeg MP3]
  F --> G[Decode plus SHA-256 metadata]
  G --> H[Versioned MySQL registration]
  H --> I[Access-checked API and React audio]
```

- `narration/generate.py` reads exact localized section bodies, checks subject/provider policy, sends pronunciation-adjusted text to the Lab and records source, model, configuration, dictionary and audio hashes. Valid matches are reused in resumable batches.
- `Narration-Lab/scripts/bilingual.py` contains speech text conversion with the configured dictionary. `narrate.py` contains `normalize_text` and `KokoroProvider.synthesize`, which use eSpeak via Kokoro's wrapper, check phoneme clause length and invoke waveform generation. `pacing.py` supplies grade defaults, segments text and places pauses. Show converted text as terminal output and point to the actual phonemizer in source.
- Kokoro-82M v1.0 is a pretrained neural TTS model with StyleTTS2-derived components and an integrated waveform decoder. A phoneme is a speech-sound unit. Phonemization maps text to pronunciation and tokenization maps the sequence to model inputs. The vocal decoder generates sample values, and FFmpeg encodes the waveform as MP3 separately. We use FP32 ONNX on the CPU, with US-English preset vectors `af_bella` and `am_adam`. An INT8 export exists in the Lab for experiments. Classroom uses FP32. [Model card](https://huggingface.co/hexgrad/Kokoro-82M)
- The Lab stores `models/kokoro/model.onnx` and `voices.bin`, under its private `.venv` environment and local asset directory. Inference uses `kokoro-onnx`, ONNX Runtime CPU, NumPy, eSpeak data, and FFmpeg via `imageio-ffmpeg`. Classroom preset uses 0.75× synthesis and 64 kbps MP3. Apache-2.0 model terms and voice/source release considerations are recorded in the [language report](grade-1-narration-language-policy.md).
- `backend/cmd/api/v2_narration.go` registers metadata, checks byte and lesson hashes, applies language and review policy, and serves access-checked audio ranges. `frontend/src/platform/NarrationPlayer.tsx` renders playback controls and remembers narrator preferences.

Pre-rendering gives teachers a chance to review exact audio and keeps inference latency and model dependencies off the learner path. The live demo writes unique files and prints real measured load and synthesis time. It creates no classroom metadata. [Live procedure](../presentation/09_LIVE_TTS_DEMONSTRATION.md)

Piper uses a different ONNX voice pipeline for Fasih v2 and Aegis in Urdu. The Yusufzai eSpeak engine is a rule-based diagnostic. The rejected PakhtoVoice model uses Orpheus token generation and SNAC decoding. Mangal uses VITS2. These Lab paths have different acceptance states and licensing terms. [Research details](peshawari-pashto-voice-feasibility-report.md)
