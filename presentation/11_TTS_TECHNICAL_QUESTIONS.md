# TTS technical questions

| Question | Meeting answer |
| --- | --- |
| Did EMA train Kokoro? | Kokoro is pretrained. EMA built its curriculum integration, speech formatting, validation, metadata and playback. |
| Parameters and inference? | Parameters are the learned weights. Inference evaluates those weights on a new input and voice preset to create a waveform. |
| ONNX Runtime? | It runs the exported graph locally. EMA enables CPUExecutionProvider on the Intel Mac. |
| Phoneme? | A speech-sound unit. The wrapper phonemizes normalized English, and the model consumes tokenized input. |
| What happens to equations? | The speech-only normalization and glossary expand supported patterns and do not edit notes. Unverified mixed-script output is held. |
| Why is Pashto difficult? | Dialect, pronunciation, language coverage, prosody, training permissions and local compute all affect suitability. Successful decoding is only a technical check. |
| What is fine-tuning? | Updating part or all of pretrained weights on new consented, aligned data. Hold out distinct sessions and lesson prompts for listening tests. |
