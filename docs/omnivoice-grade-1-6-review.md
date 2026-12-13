# OmniVoice review admission for Grades 1–6

The existing OmniVoice renderer and weights remain pinned. A later-grade job requires an exact published source hash, a matching grade and a review-only entry. The queue planner applies the strict Pashto frontend, keeps religious entries held and records rejected entries separately. Where spoken text needs an editorial variant, the manifest binds both the classroom source hash and the speech hash. The pinned inference path remains unchanged. The existing Grade 1 queue format and narrator are preserved.

Later-grade tracks use the separate experimental narrator `omnivoice-pbu-review`. The backend checks the live lesson's source hash and the recording's file hash on import. It exposes experimental tracks only through the local review flag and rejects production approval or publication of that narrator. Each rendered file and manifest are saved before the next job. The batch logs failures and retries cached files on resume without repeating valid speech synthesis.

## Current admission

- Grade 2 admits 83 nonreligious source-matched scripts to its separate 5296/8296 review profile. The primary Grade 2 database is outside the batch. One Pakistan Studies source still requires qualified review of the spoken Hadith citation. The private spoken draft spells its number as درې زره دوه سوه یو دېرش and passes strict preprocessing. The exact attribution and surrounding religious statement remain held.
- Grade 3 admits 76 scripts to its isolated 5197/8197 review profile. The decimal prices, year numerals and chart-letter exceptions use the source-matched [review drafts](http://127.0.0.1:8766/samples/grade3-pashto-normalization-review/index.html). Those recordings stay experimental until native listening is complete.
- Grade 2 and Grade 3 Islamiyat remain excluded from these batches. Grades 4–6 can use the same planner once their authored sources and isolated review profiles exist.

Run `bash scripts/pashto-review-batch.sh GRADE REVIEW_BUNDLE CLASSROOM_ASSETS PROFILE_STATE` with `EMA_NARRATION_LAB` set to the independent Lab. Set `EMA_PASHTO_DRAFTS` to the optional local draft JSON. The arguments must identify the private bundle, assets and database socket profile for that grade. Keep the queue, draft text, audio and database files in ignored storage. The batch can stop between lessons when `pashto-review/pause-requested` exists under the asset directory. Remove that marker to continue. If a hard interruption leaves a lock directory, first check that its worker and render child have exited before moving the stale lock aside. Restart with the same queue and cache path.

To retry classroom imports while a worker is rendering, run `bash scripts/pashto-review-register.sh CLASSROOM_ASSETS PROFILE_STATE watch` with absolute paths. The importer admits only tracks that still match the planned written and spoken hashes. It preserves technical validation and native-review status in the classroom track metadata.

## First classroom checkpoint

On 13 December 2026, the pinned renderer completed the first full Mathematics lesson in each isolated classroom. Grade 2 `place-value-workshop/bundles` rendered 19.94 seconds in 529.19 seconds. Grade 3 `hundreds-tens-and-ones/read-and-build` rendered 37.30 seconds in 903.54 seconds. Both passed source and media hash checks, experimental playback and next-unit access protection at 390 and 1440 pixels. Native listening remains pending. At that checkpoint 82 Grade 2 and 75 Grade 3 lessons remained in the active queues, with zero recorded synthesis failures.

The in-flight launchers initially passed renderer bookkeeping fields directly to the strict Go importer. The separate registration watcher imported both recordings from the persisted manifests without restarting either renderer. Future launchers call the same adapter directly after each lesson.

## Commercial and public distribution

The upstream OmniVoice software is Apache 2.0. The GGUF publisher identifies the converted OmniVoice weights as CC BY-NC 4.0 and separately identifies the tokenizer as Apache 2.0 and conversion tooling as MIT. Record the exact weights revision and SHA-256 values and retain applicable notices. The upstream model card identifies training-data constraints. [Upstream model card](https://huggingface.co/k2-fsa/OmniVoice#license) · [GGUF component terms](https://huggingface.co/Serveurperso/OmniVoice-GGUF#license)

CC BY-NC 4.0 permits use of licensed rights for noncommercial purposes. Where licensed material is shared under those terms, retain the applicable attribution and licence notices, link to the licence and indicate changes. Internal use in a commercial activity still needs a commercial-use analysis. For a commercial release, obtain written permission for the exact model and conversion, including commercial inference and distribution of the resulting audio, from the parties with authority to grant it. Confirm the training-data and codec scope rather than assuming the tooling licence covers the weights. [CC BY-NC 4.0 legal code](https://creativecommons.org/licenses/by-nc/4.0/legalcode.en)

The pinned profile synthesizes an automatic voice without reference audio, a named reference speaker, an embedding or a third-party recording. Confirming the rights of a future reference speaker would be a separate task. The model card does not establish that every generated recording has a freely distributable commercial licence. Confirm output-use terms in writing, including distribution, monetization and any attribution requirements. Also verify rights to the spoken lesson text and any recognizable voice or third-party content. Keep public distribution separate until those rights and native review decisions are recorded.
