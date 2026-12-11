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

## Continuation checkpoint

All four representative tracks passed protected playback and English/Pashto switching at 390px and 1440px. The [live Lab progress page](http://127.0.0.1:8766/grade1-generation-progress.html) polls measured results. It reports current work, outstanding failures, private MySQL registrations, audio storage and a rolling estimate for staged topics. The estimate excludes unstaged topics and reflects the average time per finished topic. A stale indicator identifies a stopped progress monitor.

The next content bundle stages ten individually rewritten normalization cases and two revised Pashto PDFs. Eight Mathematics topic revisions are held in the staging bundle because their six unit PDF packs need editable layouts or a verified replacement preserving their diagrams. Five Islamiyat cases are recorded individually in [normalization-review.json](../curriculum/grade-1-v2/peshawari/normalization-review.json) for qualified Arabic or citation review. The stage verifier checks original source hashes and runs the existing speech frontend against each proposed replacement.

Run the following commands from this worktree. The original running batch predates pause-marker support. Let it finish without interruption. Later batches observe the pause marker after the current topic finishes and imports.

```sh
work=output/local/grade1-omnivoice
nohup bash scripts/grade1-omnivoice-batch.sh queue >"$work/batch.log" 2>&1 </dev/null &
bash scripts/grade1-omnivoice-batch.sh status
bash scripts/grade1-omnivoice-batch.sh pause
nohup bash scripts/grade1-omnivoice-batch.sh resume >>"$work/batch.log" 2>&1 </dev/null &
EMA_DEMO_MODE=omnivoice bash scripts/ema-demo.sh import-omnivoice
tail -f "$work/batch.log"
```

Resume also retries unresolved failures and skips checksum-matching tracks. If a Mac restart leaves the batch directory, verify that this batch and the Grade 1 renderer have exited using `pgrep -fl 'grade1-omnivoice-batch.sh|narration/generate.py'` before removing just `"$work/batch-running/pid"` and `"$work/batch-running/topics"` and running `rmdir "$work/batch-running"`. Keep the state directory, caches, manifests and audio.

To restore the Lab monitor after restarting the Mac, copy the two files from `narration/lab/` into the existing Narration Lab and run `nohup python3 narration/grade1_progress.py --watch >"$work/progress-monitor.log" 2>&1 </dev/null &`. The classroom and Lab can be restarted with `EMA_DEMO_MODE=omnivoice bash scripts/ema-demo.sh start`.

The pinned runtime has a loopback persistent server with the same 32-step default, language and seed controls. The approved configuration uses no reference audio, so there is no reference embedding to cache. The current generator already caches checked sentence WAVs and encodes once per topic. A controlled benchmark of CLI wall time, model startup, first request, warm request and PCM checksums is in `output/local/grade1-omnivoice/benchmark`. Keep the approved CLI route for classroom recordings until results and audio comparison justify a change. The benchmark runs at lower priority without stopping the active batch.

GitHub rejects both the default SSH identity and an explicit attempt with the existing education identity. In the GitHub account with write access, add the public key in Settings → SSH and GPG keys. Copy only the public key with `pbcopy < ~/.ssh/id_ed25519_education.pub`. Verify with `ssh -o IdentitiesOnly=yes -i ~/.ssh/id_ed25519_education -T git@github.com`. A successful GitHub greeting can return shell status 1. Then verify the actual repository with `GIT_SSH_COMMAND='ssh -o IdentitiesOnly=yes -i ~/.ssh/id_ed25519_education' git ls-remote origin` before an audited push.

The Science and Pakistan Studies revisions have replacement PDFs checked for text extraction and visually inspected. The staged bundle passed the structural validator with zero gaps. The local normalization continuation waits for the current batch lock to clear, then validates and imports the two eligible units into the isolated review and runs the expanded 12-topic queue. For manual continuation between batches, run `bash scripts/grade1-promote-normalization.sh` followed by `bash scripts/grade1-omnivoice-batch.sh queue`. The eight Mathematics drafts remain separate from the live bundle.

The short-prompt benchmark under active batch load measured 34.91 s for the CLI, 2.56 s for server readiness, 34.89 s for the first server request and 39.72 s for a subsequent warm request. All three outputs decoded and were 1.20 s long. The two server PCM checksums matched each other and differed from the CLI checksum. The sample indicates that synthesis dominates startup under these conditions. Keep the approved renderer in production. A broader idle benchmark and native listening comparison are needed before changing runtimes. The dashboard passed Chromium checks at both 390px and 1440px.

## Full Grade 1 vocabulary pass

The 69 remaining unflagged topics now have individual child-facing written revisions, validated against their source hashes. The breakdown is Mathematics 24, Science 19, Pakistan Studies 13 and Islamiyat 13. With the eight previously staged Mathematics revisions, the two other normalization revisions and the original ten topics, **89 of 94** have reviewed writing. The five original Islamiyat exceptions retain their original text and remain individually recorded in the normalization review. Ten additional Islamiyat revisions preserve Arabic and religious terminology in writing and hold synthesis for qualified listening. The verified next queue contains 79 jobs: Mathematics 35, Science 23, Pakistan Studies 16 and Islamiyat 5.

The 36 updated Pashto note PDFs contain 57 pages with extractable text. The Mathematics notes use the original layout generators, including numeral grids, ten frames, arrays, and original SVG artwork. The protected-content comparison confirmed identical English and Urdu text, objectives, assessments, answer data, activities and homework resources versus the active bundle. The generated notes are new versioned files, and their prior assets remain on disk. Both curriculum structural validation and the isolated Go import dry run passed. Chromium course, progression, assessment and narration regression checks passed on the existing classroom at 390px and 1440px.

The original 10-job batch retains ownership until it completes. The waiting local continuation imports the verified editorial bundle into the isolated profile and starts the 79-job queue. Each successful recording is reconciled, registered and made available as it finishes. The approved CLI and completed audio are reused. The dashboard shows the active queue and vocabulary count separately. The end of each updated batch writes a snapshot below. If the Mac restarts before promotion, follow the existing promotion and resume commands with the verified editorial bundle and caches intact.

The original five Islamiyat cases are `daily-words/topic-2`, `dua-for-learning/topic-1`, `prophets/topic-1`, `seerah/topic-1` and `cleanliness/topic-1`. The ten additional written-only topics and the specific audio review condition are recorded in `curriculum/grade-1-v2/peshawari/islamiyat-plain-language.json`. Native listening is also pending for the technically validated recordings.

## Handoff and exact inventory

The active batch is left running. The waiting continuation publishes the verified content to the private classroom on port 5195 only after the current batch lock clears, then starts the 79-job queue. The Lab reconciles that queue and its 15 held topics against all 94 current lesson identities. It distinguishes jobs waiting for content import from jobs waiting for the renderer, and includes an approximate wall-time estimate for the full unheld workload. Duplicate identities and mismatched source hashes fail reconciliation. Classroom availability requires the exact database topic, current Pashto source hash, narrator configuration and recorded audio digest.

The [single Islamiyat review document](grade-1-islamiyat-narration-exceptions.md) contains the exact 15 Pashto passages, EMA English teaching counterparts, citations and individual approval questions. All 15 remain outside the renderer queue. The other 79 jobs can complete independently.

After the handoff, the scheduled checks cover the original classroom and playback regressions and a separate browser test for the new text and PDF bytes across the four Pashto-enabled subjects. From this worktree, the targeted check can also be rerun with:

```sh
EMA_CHROME_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
  node frontend/tests/browser/grade1-pashto-publication.mjs
```

## Verified local handoff

The original ten recordings completed and were registered. Its wrapper logged a shell error after the final recording and import. The separate handoff acquired the released lock, validated and imported all 63 units, and started the 79-job queue. It reused the existing ten files by hash. No recording had to be repeated.

The post-import Chromium tests passed on both 390px and 1440px viewports. In all four Pashto-enabled subjects, the UI showed the exact revised Pashto text and the downloaded note PDF matched the staged file hash. All six subjects passed the classroom, assessment and progression suite. The four bilingual courses passed Pashto playback, English switching and locked-audio checks. The original 36 revised note PDFs and 57 pages remain in the private asset store.

The approved CLI is still active. The rolling forecast covers the 69 outstanding jobs outside the 15 Islamiyat holds. Completed jobs continue to be checked against current note text and the isolated MySQL associations. Each technically validated topic still awaits native listening.

## Unattended completion

The expanded batch remains under its existing Bash owner and uses the approved CLI. The wrapper's original line-30 error occurred after the final MP3 and database import. A minimal throwaway Bash fixture reproduced a trailing command fragment after an in-place edit of a running script. The historical log and changes to the live script are consistent with the same read-offset problem. The subsequent handoff completed and reused the previous audio. Do not edit a wrapper file while Bash is reading it.

If a future interruption requires an authorized resume, follow the existing PID and stale-lock checks first. To insulate the new Bash process from later edits without changing the wrapper or renderer, launch it with its script body captured at startup:

```sh
nohup bash -c "$(cat scripts/grade1-omnivoice-batch.sh)" scripts/grade1-omnivoice-batch.sh resume \
  >>output/local/grade1-omnivoice/batch.log 2>&1 </dev/null &
```

The completion observer is independent of the renderer. It refreshes a private consolidated listening pack and progress checkpoint whenever another recording validates or imports. If the wrapper has exited with technically validated assets that still need import, the observer replays only the existing private manifest. It never starts synthesis. After the batch lock is released and exactly 79 tracks match the live classroom, it runs the final suite and writes its per-check logs, report and inventory in `output/local/grade1-omnivoice/completion`. The final delivery test checks each live Pashto lesson hash, downloads and hashes each audio file under normal progression, and confirms direct audio remains protected. Use the separate [Islamiyat exceptions review](grade-1-islamiyat-narration-exceptions.md) for the 15 held passages.

To restore just the observer after a restart, run `nohup python3 narration/grade1_completion.py --watch >>output/local/grade1-omnivoice/completion-watch.log 2>&1 </dev/null &`. The single-operator observer lock prevents overlapping verification. Reuse the original batch cache and completed manifests.

## 9 December local recovery

The Mac booted at 23:14 PKT on 8 December. Nineteen completed tracks and their source hashes survived. The old renderer and loopback services were absent and both owner locks were stale. The stale lock directories were archived in local ignored storage. The isolated MySQL profile performed crash recovery, and the existing React, Go and Lab services were restored on ports 5195, 8195 and 8766. The captured-wrapper resume verified the 19 cached recordings before proceeding to Mathematics `maths-04/lesson-1`. The completion observer and live monitor were restored independently.

The existing canonical `EMA.code-workspace` already includes this V2 worktree and the independent Narration Lab. The Lab review page now groups tracks by subject, unit and topic. Review decisions are stored in browser-local storage by recording revision and can be exported as JSON. These decisions do not change distribution rights or classroom status. Install the checked-in review page on another local copy by copying `narration/lab/grade1-omnivoice-review.html` and `narration/lab/grade1-omnivoice-review.js` into the independent Narration Lab.

Revalidated 36 revised Pashto PDFs with 57 extractable pages, the 63-unit curriculum and protected audio decoding. Chromium checks passed for the six-subject classroom and four-subject revised notes and PDF delivery. The final 79-track suite remains gated on completion. SSH authentication still rejects the education identity. No remote write occurred.

The [native-listening checklist](grade-1-omnivoice-native-listening.md) documents the five per-recording checks, flag export, and isolated single-track re-render procedure. The active renderer and completion observer retain their original processes.

### GitHub SSH recovery

GitHub accepted the existing public key. Apple SSH authenticated using the saved Keychain passphrase after enabling `UseKeychain=yes` in this repository’s Git SSH command. Repository read access was verified before auditing the outgoing source range.

<!-- latest batch snapshot -->

## Latest batch snapshot

2026-12-09T15:40:01.867916+00:00 · Source-reviewed topics 89. Admitted jobs 79. Technically validated 79. Imported 79. Classroom-servable 79. Pending native listening 79. Unresolved render failures 0.

## Local library verification

The Grade 1 isolated classroom and Narration Lab were restored for loopback review. The [library dashboard](http://127.0.0.1:8766/classroom-library.html) and [downloadable report](http://127.0.0.1:8766/reports/classroom-library-verification/inventory.json) reconcile the current lesson source and database association for all 333 registered MP3 files. The inventory contains 119 Bella, 119 Adam, 79 Peshawari Pashto and 16 experimental Urdu recordings, totaling 8,547.98 decoded seconds and 68,462,460 bytes. The 16 matching Urdu source WAVs are listed separately. The human-readable report is in the Lab at `reports/classroom-library-verification/report.md`. Ten English recordings triggered a pause screen for individual listening. All 15 Islamiyat exceptions remain held. No narration was regenerated or marked approved by the audit.

All 333 protected classroom media responses matched their registered hashes, with fresh sessions denied access to locked units. Representative playback and language switching passed at mobile and desktop widths.
