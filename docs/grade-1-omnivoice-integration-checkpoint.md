# Grade 1 OmniVoice integration checkpoint

Branch `feature/presentation-readiness`, based on `88090746a911c778f40d605cafa2fc7c23cc55e6`. The owner approved the Peshawari dialect, tested OmniVoice configuration and integration. This checkpoint uses the existing classroom and private loopback import with a separate MySQL profile. Preserving the existing populated profiles avoids any claim that a live database migration has been approved.

## Curriculum and release scope

Grade 1 contains 63 units and 166 topics across six subjects. Four courses contain 94 nonempty Pashto topics. Ten plain-language passages were applied to their full note bodies, within the 14 Peshawari notes staged from the preceding milestone. The other 84 Pashto narration topics still need topic-level conversion and/or assessment of the source for safe synthesis. English and Urdu lecture content, grading prompts and answers, activities and academic progression are unchanged. Exact-match Pashto directions were simplified across selected activities, assessments and exams. Nine revised Pashto lecture PDFs and three Pashto homework PDFs were generated in a new versioned asset directory. Legacy notes in Counting, Maths 05, Maths 09 and English 07 are held for source-level layout edits. Existing English PDFs and Pashto originals remain in the asset directory.

An engine approval is recorded separately from per-recording listening and distribution rights. The converted model is CC BY-NC 4.0, and the original model card identifies CC BY-NC weights. No new recording is marked published. The review profile serves generated audio only through loopback and under existing lesson access checks. Preserve Arabic text and recitation guidance. Prepare only explicit source-hashed Pashto queues with complete narrative text and no embedded recitation. [GGUF terms](https://huggingface.co/Serveurperso/OmniVoice-GGUF#license) · [Upstream model](https://huggingface.co/k2-fsa/OmniVoice#license)

## Local paths and resumption

- [Grade 1 classroom review](http://127.0.0.1:5195/grades/1), Go API on 8195, physical profile `grade1-omnivoice-review`.
- [Lab QA](http://127.0.0.1:8766/grade1-omnivoice-review.html) compares the previous and current full text. It links only the private verified files and shows settings, time, duration and human review status.
- Work directory `output/local/grade1-omnivoice` contains the staged bundle, four-topic technical smoke queue, ten-topic generation queue and manifests. `progress.json` records per-subject inventory and validated counts after each reconciliation. The resumable WAV segments and topic MP3s use local ignored storage.
- The base assets and existing English and experimental Urdu recordings remain in `output/local/grade1-review`. Atomic manifest writes prevent half-written catalog entries. The current source hash is checked both in the batch tooling and in the Go API.

From the existing V2 worktree:

```sh
# In a terminal, keep the main application running against its isolated review profile.
EMA_DEMO_MODE=omnivoice bash scripts/ema-demo.sh foreground

# In a second terminal, use this only when no other renderer is writing the same manifest.
bash scripts/grade1-omnivoice-batch.sh smoke
# After representative technical checks, continue the prepared topics.
bash scripts/grade1-omnivoice-batch.sh queue
```

The driver processes one topic at a time, restores exact matching recordings on restart and updates the private working catalog. Scope expansion requires checked content and the associated source hashes. Never register unverified or stale audio by removing the source guard. A failed attempt is appended to the local `render-failures.tsv`.

See [generation and release guide](narration-generation-guide.md) and [approval and glossary context](peshawari-vocabulary-review.md).

## Validation and measured progress

| Subject | Eligible topics | Plain-language topics staged |
| --- | ---: | ---: |
| Mathematics | 35 | 3 |
| Science | 23 | 3 |
| Pakistan Studies | 16 | 2 |
| Islamiyat | 20 | 2 |
| Total | 94 | 10 |

The first technical pass was Islamiyat, Prayer, topic 1. It took 272.35 seconds to generate 15.54 seconds of audio and stored 125,036 bytes in the MP3. Its five cached source segments can be reused by an interrupted render. The live Lab inventory and ignored `progress.json` are the current counts during subsequent batches. Human listening is pending for all newly rendered files.

Structural validation found zero curriculum gaps. Its 498 pending entries are the legacy mixed-language planning inventory. The 94-topic Pashto table above is the eligible scope for OmniVoice. The isolated MySQL integration suite, Go vet, frontend unit tests, lint and production build, and six Python narration tests passed. Chromium classroom regression tests passed in all six subjects at 390px and 1440px. The first OmniVoice recording passed playback and English switching checks at both widths, and a direct audio request from a fresh locked session returned 403. All twelve revised PDFs rendered to 13 pages. Layout was also visually checked on representative note and worksheet pages.

Continue the educator review of the remaining 84 topic bodies and associated Pashto text in worksheets, illustrations, assessment items, feedback and UI. Reprint affected Pashto PDFs only, including the held legacy note packs once editable layouts are available. Add an eligible topic to the queue only after its complete current source and speech normalization have been checked. Listen for omissions, pronunciation and continuity before classroom release. Keep licensing and native listening status visible separately from technical validation.

If rebuilding the local staging files from the preceding review:

```sh
work=output/local/grade1-omnivoice
prior=output/local/peshawari-pashto/import.json
python3 curriculum/tools/apply-peshawari-notes.py "$prior" "$work/import.json" --plain-vocabulary
python3 curriculum/tools/print-peshawari-notes.py "$prior" "$work/import.json" output/local/grade1-review \
  --playwright "$PWD/output/local/browser-tools" \
  --chrome '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
python3 narration/grade1_omnivoice_review.py --initialize-queues
```

Archive existing queue files before rebuilding them. Preserve the segment cache and raw track manifest. GitHub SSH authentication currently returns `Permission denied (publickey)`. The branch is a local checkpoint pending authenticated review of the outgoing range.

The Mathematics `maths-05/lesson-1` track also passed playback at both viewport sizes. It took 459.64 seconds to render 28.24 seconds of audio and stores 226,604 bytes. The first two imported MP3s occupy 351,640 bytes in total. The local `normalization-inventory.json` records preflight results for all 94 topics. All ten staged sources pass. Among the remaining 84, 69 pass normalization alone and 15 need explicit review. Ten contain invisible controls or presentation forms and five contain values beyond the reviewed 0–20 vocabulary. A normalization pass is separate from a vocabulary or pronunciation review.
