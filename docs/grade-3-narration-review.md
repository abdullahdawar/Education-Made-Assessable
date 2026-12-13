# Grade 3 narration review

Grade 3 Mathematics, English, Science and Pakistan Studies use the existing Kokoro FP32 Bella and Adam profiles in the independent Narration Lab. The upstream Kokoro model carries Apache-2.0 terms. Recordings are for local classroom review while listening and any applicable public distribution clearances remain pending. [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M) · [EMA profile and rights notes](grade-1-narration-language-policy.md)

Run from the Grade 3 worktree with `EMA_NARRATION_LAB` set to the independent Lab directory and the Grade 3 review classroom running. Start that classroom with `EMA_EXPERIMENTAL_NARRATION=1` for private loopback playback of generated tracks.

```sh
bash narration/grade3-english-review.sh generate
# Register a validated manifest snapshot without stopping an active renderer.
bash narration/grade3-english-review.sh import
```

Generation filters to published Grade 3 Mathematics, English, Science and Pakistan Studies lessons and the English language only. The renderer saves entries per completed recording and checks matching source, configuration and audio hashes when resuming. The wrapper validates the completed manifest and registers it against the Grade 3 profile's local MySQL socket. Keep the manifest and audio under the ignored `output/local/grade3-review` directory. The wrapper lock prevents overlapping runs. After an interrupted process that could not release its lock, confirm there is no active recording process before moving the stale lock aside.

## Held workloads

- Peshawari Pashto lessons retain normalization review. The compatible OmniVoice renderer currently gates Pashto to source-matched Grade 1 queues, and its converted weights carry CC BY-NC terms. A later explicitly eligible queue must match reviewed Grade 3 source hashes before any renders. [OmniVoice terms](https://huggingface.co/Serveurperso/OmniVoice-GGUF#license)
- Pakistani Urdu presets remain experimental pending pronunciation, voice and output-rights review. Arabic and other religious holds remain in effect. No use of experimental Urdu voices or Arabic synthesis is included here.

Both languages now have separate, reproducible private evaluation workflows. [Peshawari Pashto](peshawari-narration-admission-review.md) · [Pakistani Urdu](urdu-narration-admission-review.md)
