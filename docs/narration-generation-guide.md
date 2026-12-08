# Narration generation and publication

For the private Grade 1 OmniVoice workflow, use the source-hashed queues and isolated MySQL import described in the [OmniVoice integration checkpoint](grade-1-omnivoice-integration-checkpoint.md).


The canonical input is the exact localized `body` stored and shown by the V2 unit viewer. Use the published-note export or the exact imported bundle. A generation-only copy may be used in an isolated review database. Source SHA-256 checks reject assets from a different revision at import and at playback. No Lab demonstration scripts are used.

## Author a lesson

The existing `lessons` array is accepted unchanged. Each legacy lesson is a single section and receives a deterministic ordinal ID such as `lesson-1`. Keep legacy ordering stable. For new content add an explicit lesson ID. A lesson can either provide a localized `body` or an ordered array of `sections`, each with an `id`, `label` and localized `body`. The combined ID is `lesson-id/section-id`. Keep IDs stable when inserting or reordering sections. Missing localized notes remain unavailable for narration in that locale.

## Generate and validate

Use the sibling Narration Lab environment so the V2 checkout only needs the orchestration script. Prepare the existing Lab models and packages as documented there. Build the Go CLI from the repository root and configure its existing MySQL environment explicitly against the intended database.

```sh
(cd backend && go build -o ../output/local/ema-api ./cmd/api)
output/local/ema-api narration export published > output/local/published-notes.json
LAB="$PWD/../../Narration-Lab"
WORK="$PWD/output/local/narration-staging"
mkdir -p "$WORK"
"$LAB/.venv/bin/python" narration/generate.py output/local/published-notes.json \
  --lab "$LAB" --assets "$WORK" --manifest "$WORK/tracks.json" \
  --grade 1 --subject mathematics --unit counting --language en
"$LAB/.venv/bin/python" narration/generate.py output/local/published-notes.json \
  --lab "$LAB" --assets "$WORK" --manifest "$WORK/tracks.json" --validate-only
```

Select scope with `--grade`, `--subject`, `--unit`, `--section`, `--language` and `--narrator`. Repeatable filters accept multiple values. Use one writer per manifest and separate overlapping generation runs. Successful jobs are recorded immediately. Repeating a command checks the cached version and byte digest, skips valid recordings, and retries missing or failed jobs. The log records duration, synthesis time, storage and per-job errors. Validation decodes each MP3 with FFmpeg. Check the exit code and job logs before registration.

The lab expands numerals and mathematical expressions and applies grade pacing, pronunciation terms and regional speech rules to a derived speech string. Missing pronunciation rules can make a job fail. Pashto recording generation is on hold pending an approved replacement. The classroom keeps its Pashto text. Use explicit glossary entries that retain the source meaning.

Use a fresh manifest when changing a profile configuration. A single import must contain only one current configuration per narrator. An updated configuration supersedes that profile's existing assets on registration. New note hashes require review again. Old files and version records remain available to local operators for audit. A preview can batch experimental and generated tracks in a dedicated development profile.

## Review and publish

Use the configured resource root as `EMA_ASSETS`. Stage and validate MP3s there, then use these explicit commands against the authorized destination database.

```sh
output/local/ema-api narration validate /absolute/path/tracks.json
output/local/ema-api narration import /absolute/path/tracks.json
output/local/ema-api narration list all
output/local/ema-api narration review RECORDING_ID
output/local/ema-api narration approve RECORDING_ID REVIEWER verified-language-voice-pacing-and-rights
output/local/ema-api narration publish RECORDING_ID
```

Listen to the exact asset before approval. Confirm language, voice, pronunciation, source fidelity, pacing, model terms and audio distribution rights. Pashto also needs a fluent-speaker reviewer. Mangal Paktika is rejected and archived. Its identifier and model fingerprint are blocked during import and playback. Reconcile historical manifests before importing into a new review profile. For a cleared model use a distinct non-experimental profile ID, generate fresh tracks, and complete review. Review provisioning binds the API to loopback and serves private no-store responses. Keep the development proxy on loopback and exclude the experimental setting from any shared or public server.

## Change the model

The Lab owns synthesis. Register a new Lab adapter implementing `assets(selector)` and `synthesize(text, voice, language, speed)`, then select it in the generator registry and update the profile. The Go API and React player consume asset metadata, independent of the adapter. Keep the same language and stable learner-visible preference key if replacing an authorized non-experimental voice of the same identity. Choose a new key when changing the approved identity or experimental classification. Change the profile revision when generation behavior or approved parameters change. For a future presentation language, extend V2's locale registry and note schema, add the Lab locale and tests, then configure profiles. The shared player and storage design support the same flow for new subjects and sections.

Store the deployable MP3s under `EMA_ASSETS/audio/grade-N/subject/unit/section/language/narrator/version/`. Keep raw WAVs and temporary renders in offline staging. The API exposes recording IDs, so changing the backing store later can keep both the curriculum and classroom URLs stable. Keep the resource root private and serve assets through the access-checked API.

## Reopen the representative review

From this worktree, after generation has produced the local review bundle and merged manifest, run:

```sh
REVIEW="$PWD/output/local/narration-review"
EMA_DEV_PROFILE=narration-review EMA_WEB_PORT=5186 EMA_API_PORT=8186 \
  EMA_ASSETS="$REVIEW" EMA_BUNDLE="$REVIEW/import.json" \
  EMA_NARRATION_MANIFEST="$REVIEW/tracks.json" EMA_EXPERIMENTAL_NARRATION=1 \
  bash scripts/dev.sh start
```

Open [the local classroom](http://127.0.0.1:5186/). For a new review, use `python3 narration/demo_bundle.py output/local/v2-grade-1 "$REVIEW"` to copy the bundle and resources. Scope generation to Grade 1 and units `counting`, `english-01`, and `science-01`; use `--language en` for `english-01`. Combine the three scoped JSON arrays to produce `tracks.json`. The copy enables the existing draft Science unit for local classroom testing. It contains the same notes; the canonical bundle keeps its original publication state.

The [Peshawari Pashto continuation checkpoint](peshawari-pashto-continuation-checkpoint.md) supersedes the old Pashto playback example. The [Grade 1 narration checkpoint](grade-1-narration-checkpoint.md) has the eligibility-filtered English resume command, the private Urdu pilot command, and the isolated classroom import command. The [subject language policy report](grade-1-narration-language-policy.md) has the allowed locales, model versions and review holds.
