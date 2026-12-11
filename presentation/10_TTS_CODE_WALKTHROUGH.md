# TTS code walkthrough

1. Open `scripts/tts_demo.py` for terminal arguments, original Counting source and output.
2. In the Lab root open `scripts/bilingual.py` at `speech_text`, then `scripts/pacing.py` at `resolve`.
3. Open `scripts/narrate.py` at `KokoroProvider`, `render` and `write_audio`. Trace the phonemizer, ONNX CPU session, waveform generation, FFmpeg and decode checks.
4. Return to `narration/generate.py` for lesson/section scope and hashes. Open `backend/cmd/api/v2_narration.go` for registration and protected transport and `frontend/src/platform/NarrationPlayer.tsx` for browser playback.
