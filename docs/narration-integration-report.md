# V2 narration integration

The universal classroom reads narration from the same canonical unit content as the visible lesson notes. The unit viewer attaches one player to any unit with notes. Languages share semantic section IDs, while each recording has its own duration. The platform language switch releases the old media element and preserves the selected section and anonymous learning identity. Narrator preference is stored per language on the browser. Selecting or switching language does not start playback. Complete-lecture playback advances through a contiguous set of sections when all are available.

The asset API and catalog both reuse the unit access check. Stale source hashes and superseded profile versions are excluded. MP3 requests check the file signature and checksum before serving HTTP range responses. Audio URLs are issued only for allowed recordings, and the player delays fetching any recording until selected. Notes remain readable with missing, stale or unplayable audio.

## Storage and lifecycle

Migration 003 adds `v2_narrators` and `v2_narration` with foreign keys to units and profiles, a version uniqueness constraint and status index. Grade, subject and unit are inherited through the unit and course records. The stable section belongs to the versioned unit payload and is checked against its selected language during registration and serving. Each row carries source, profile, model, pronunciation dictionary and audio hashes, generation settings, duration, review state and asset location.

A missing record represents not generated. Local manifests report queued and failed work through the batch run and job log. A validated import creates generated or experimental records. The public publication sequence is generated, under review, approved, published. Source edits or configuration replacement mark affected rows stale. Runtime checks also reject mismatches independently of the stale marker. An experimental profile cannot be promoted with the status commands. The review environment can listen to generated and experimental tracks over its loopback server.

## Voice registry

| Profile | Exact Lab preset | Use |
| --- | --- | --- |
| Bella | Kokoro FP32, `af_bella`, US English | Existing approved English voice preset |
| Adam | Kokoro FP32, `am_adam`, US English | User previously selected Adam in response to the James preset discrepancy |
| Mangal Paktika | Hussainm10 VITS2, `mangal-v1`, G_314000 | Experimental, local listening only |

The current generation applies the Lab's existing Grade 1 generation speed of 0.75 to these samples. Playback defaults to 1× relative to that recording. Existing Lab model releases and voice licences are documented in its model report. Kokoro's model is Apache-2.0. Mangal's publisher describes weights and samples as research and educational use. Obtain applicable recording and distribution rights before any release. [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M) · [Mangal model and terms](https://github.com/Hussainm10/Pashto-Text-to-Speech)

## Representative curriculum

The local demonstration uses the existing Grade 1 Counting, English Letters and Sounds, and Science Living Things notes. The Science example is published only inside the isolated review copy. English's Pashto notes include Latin grapheme, word and sentence exercises. The script-only experimental model cannot faithfully speak that mixed-script lesson, so the player retains its notes and gives a clear missing-audio state. The architecture accepts future courses through the same import and publication flow.

## Capacity

A 64 kbps mono MP3 uses approximately 0.48 MB per audio minute per narrator. A 48 kbps comparison uses approximately 0.36 MB per minute. For three narrators and ten minutes of audio per unit, budget about 14.4 MB per unit at 64 kbps, or 1.44 GB per 100 units, with raw sources stored separately. 64 kbps is the conservative review default for classroom speech. Generation estimates should use measured seconds per audio minute for each provider and target Mac, rather than scheduling all 39 courses from a single sample.

See the [generation guide](narration-generation-guide.md) for local workflow, review, model changes and startup.

## Local verification and measured samples

The Intel Core i9 Mac rendered 11 MP3s from canonical Grade 1 notes with network access denied. The render jobs ran concurrently, so elapsed timings include CPU contention.

| Narrator | Clips | Audio | Synthesis wall time | MP3 storage |
| --- | ---: | ---: | ---: | ---: |
| Bella | 4 | 292.2 s | 348.4 s | 2.34 MB |
| Adam | 4 | 282.9 s | 246.6 s | 2.27 MB |
| Mangal Paktika | 3 | 253.5 s | 174.2 s | 2.03 MB |

On the two matched Science takes at the same signal gain, 64 kbps improved sample-domain signal-to-error ratio from 18.8 to 21.5 dB for Bella and from 24.8 to 25.8 dB for Mangal compared with 48 kbps. 48 kbps was about 25% smaller. Both encodings decoded successfully. This comparison measures compression error. Classroom listening and pronunciation approval remain separate.

Verification covered:

- 30 frontend tests, lint and the production build.
- Go tests and vet on the disposable MySQL instance, including migration replay, stable IDs, exact source invalidation, configuration invalidation, corruption, byte ranges and locked-unit/experimental visibility.
- Chromium 375 px and 1440 px learner journey regressions for existing assessments, downloads and progression.
- Chromium 390 px and 1440 px real-content narration, including individual and continuous playing, seeking, keyboard restart, speed, mute, locale, semantic position, preferences, missing/corrupt audio and unchanged anonymous progress.
- Scoped rerun reusing all three existing Counting versions and an FFmpeg decode of all 11 manifest MP3s.

The private review bundle, asset and timing logs, and four classroom screenshots are in the ignored `output/local/narration-review/` directory. Public release of the generated recordings remains a separate rights and listening review. Audio for the Pashto presentation of the code-switched English text is pending a suitable provider. Changes to shared Lab pacing and adapter code may conservatively invalidate an entire affected profile.
