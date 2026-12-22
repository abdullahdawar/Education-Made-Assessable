# EMA narration progress across Grades 1–3

This checkpoint records local pipeline progress on 13 December 2026. Source entries, encoded recordings, classroom registration and native-language approval are tracked separately.

| Grade | English | Peshawari Pashto | Pakistani Urdu and religious holds |
| --- | --- | --- | --- |
| 1 | All 238 eligible Bella/Adam recordings match current lesson hashes. The 40 gaps remain held for voice quality or mixed script. | 79 admitted recordings are preserved. | 16 recorded Urdu excerpts remain experimental. The 15 Islamiyat exceptions remain held. |
| 2 | All 216 Bella/Adam recordings from 108 eligible passages were generated and registered in a separate review profile covering English, Mathematics, Science and Pakistan Studies. Four first-unit clips passed browser playback and served-hash checks. Existing classroom data was preserved. | 84 scripts remain in normalization review. Script preflight passed 83 and flagged one numeral beyond the existing reviewed vocabulary. | 20 Urdu scripts remain on voice hold, 28 Islamiyat scripts on religious wording review and two Arabic passages on qualified recitation hold. |
| 3 | All 224 Bella and Adam recordings from 35 Mathematics, 36 English, 24 Science and 17 Pakistan Studies passages are generated, validated and registered. Both voices passed frontend playback at 390px and 1440px in all four courses. | All 76 Mathematics, Science and Pakistan Studies sources remain on normalization review. Script preflight passed 73. Three proposed spoken drafts now pass and await native review. | Grade 3 Urdu has 29 validated source hashes under the voice and output-rights hold. All 50 Islamiyat sources remain held for religious wording review. |

Recovered after the session interruption. Both English workers had stopped after completing their eligible queues. Grade 2 produced 7,581.95 audio seconds in 4,001.25 logged synthesis seconds, using 60,809,376 bytes. Grade 3 produced 7,829.58 audio seconds in 4,270.80 logged synthesis seconds, using 62,797,312 bytes. The 48 Science recordings accounted for 1,587.91 audio seconds and 12,738,240 bytes. The 34 Pakistan Studies recordings account for 1,358.31 audio seconds, 10,890,392 bytes and 709.04 logged synthesis seconds (1.92 audio seconds per logged synthesis second). There are no pending or unresolved failed jobs in these completed English scopes. A four-clip Grade 3 diagnostic sample across both voices found no silence of at least 1.5 seconds below −45 dB and peaks from −3.8 to −3.3 dB. Pronunciation, phrasing and native-language approval remain open.

The render configuration uses one Kokoro worker per active grade queue. During concurrent runs the two worker processes each used roughly four logical CPU cores on the 16-logical-CPU, 32-GiB review host. The two checkpoints represent 1.69–1.89 seconds of encoded audio per logged second of synthesis. That measurement does not include validation, import or cooldown. Keep two workers as the observed concurrent configuration while checks are running.

[Grade 2 local audio preview](http://127.0.0.1:5296/units/1) · [Grade 3 Mathematics classroom](http://127.0.0.1:5197/courses/15) · [Grade 3 launcher and hold details](grade-3-narration-review.md)

Pashto classroom evaluation now uses grade-aware source admission. Grade 2 and Grade 3 launched batches for 83 and 76 admitted scripts, with experimental status and native listening tracked separately. The counts in the registration table above capture the earlier production-style inventory. Urdu bulk generation remains stopped pending voice quality and output-rights review. [OmniVoice queue and licensing](omnivoice-grade-1-6-review.md)

To measure current English render progress, run `python3 narration/english_queue_progress.py output/local/grade3-review/narration-queue.json output/local/grade3-review/english-tracks.json` from the Grade 3 checkout. The command joins current planned sources to rendered files by lesson and source hash. Classroom registration and educator approval are verified separately.


## Current classroom registrations by subject

Grade 2 figures refer to the separate audio preview database. Grade 1 Urdu is experimental. Private Pashto and Urdu trial clips for Grade 3 are outside the classroom counts.

| Subject | Grade 1 English / Pashto / Urdu | Grade 2 English / Pashto / Urdu | Grade 3 English / Pashto / Urdu |
| --- | ---: | ---: | ---: |
| Mathematics | 70 / 35 / 0 | 76 / 0 / 0 | 70 / 0 / 0 |
| English | 68 / 0 / 0 | 48 / 0 / 0 | 72 / 0 / 0 |
| Science | 46 / 23 / 0 | 60 / 0 / 0 | 48 / 0 / 0 |
| Urdu | 0 / 0 / 16 | 0 / 0 / 0 | 0 / 0 / 0 |
| Islamiyat | 22 / 5 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Pakistan Studies | 32 / 16 / 0 | 32 / 0 / 0 | 34 / 0 / 0 |
| **Total** | **238 / 79 / 16** | **216 / 0 / 0** | **224 / 0 / 0** |

## Private narration evaluations

Peshawari Pashto uses the same pinned OmniVoice CPU CLI and voice settings as the previously admitted Grade 1 recordings. Its separate excerpt evaluator verifies assets and fingerprints the reviewed input without changing classroom admission. Grade 2 and Grade 3 still require native wording review and source-matched admission. Verify non-commercial conditions and obtain any additional licence required before broader distribution. [Pashto hold analysis](peshawari-narration-admission-review.md) · [Playable Lab evaluations](http://127.0.0.1:8766/samples/grade3-pashto-evaluation/index.html)

Pakistani Urdu has five technically checked local Fasih v2 evaluation clips. The tests reproduced the engine silently dropping raw Urdu digits. A separate preflight now requires explicit reviewed spoken forms and preserves both the original source hash and draft speech hash. Native pronunciation, production output rights and speaker clearance remain open. [Urdu hold analysis](urdu-narration-admission-review.md) · [Playable Lab evaluations](http://127.0.0.1:8766/samples/urdu-grade3-review/index.html)

## Grade 4 development

Nine imported units produced 48 exact-source scripts. Of these, 21 English scripts are eligible for Bella and Adam (42 track jobs), 18 Pashto scripts pass OmniVoice preprocessing, three Urdu scripts remain on the experimental-voice hold and six Islamiyat language scripts remain on religious wording hold.

At 23:57 PKT on 13 December 2026, the Grade 4 manifest contained 16 validated English tracks and the isolated classroom database contained 15 registered English tracks. Bella and Adam passed browser playback on the first Mathematics and Computing lessons. The Grade 4 OmniVoice renderer was still working on its first complete track. The initial queue contains six jobs, and the continuation process will admit the full 18 after the active lock clears. The workers cache source-matched outputs and remain independent of the Grade 1–3 review profiles. Native listening is pending. [Grade 4 checkpoint](grade-4-continuation-checkpoint.md) · [OmniVoice licensing](omnivoice-grade-1-6-review.md)

Earlier in this Grade 4 development session the active earlier-grade manifests contained 28 Grade 2 and 33 Grade 3 technically generated Pashto recordings with zero logged synthesis failures. The 15 and 25 held sources remained held. These manifest counts describe rendered files. Classroom availability depends on registration and learner progression.

## Grade 4 accelerated resumption, 15 December

The disposable accelerated review now contains 241 source scripts. There are 118 English scripts admitted by subject policy for Bella and Adam, 91 nonreligious Pashto candidates and 32 Urdu or Islamiyat holds. The strict OmniVoice preflight admitted 80 scripts and held 11 Mathematics scripts containing numbers outside the reviewed spoken vocabulary. Ten Islamiyat Pashto rows also remained held. Source-hashed drafts and native listening decisions remain separate.

As of 20:16 PKT, the accelerated English manifest held 56 recordings, with 55 registered in the disposable QA database. The batch retains 48 previously generated tracks and resumes eligible Mathematics, English and Science lessons with periodic validation and registration. The established Grade 4 review retained 42 English and one Pashto recording. No audio was published. Grade 2 and Grade 3 Pashto manifests held 79 and 71 recordings at the same reading. The existing priority worker continued under its own profile.

The [offline compatibility handoff](grade-4-offline-compatibility-handoff.md) describes resource and source hashes. It carries no private audio, official questions or marking definitions.

## 17 December Stream A inventory

The accelerated bundle contains 256 lesson-language scripts. It includes 124 English candidates for two existing voice profiles and 97 nonreligious Pashto preprocessing candidates. The 35 religious and Urdu holds remain in the queue. The cumulative count of existing recordings is a separate measure. Earlier checkpoints retain the 333 Grade 1 tracks, 216 Grade 2 English and 224 Grade 3 English. The resumed Pashto manifests showed 79 Grade 2 tracks and 73 Grade 3 tracks when inspected. The original Grade 4 Pashto review manifest showed one recording. The active Grade 4 workers retained their existing locks and manifests.

The accelerated English manifest contained 209 recordings at the inspection point, and the disposable database held 200 English and one Pashto registration. The [Stream B inventory](grade-4-stream-b-inventory.json) records source-matched database metadata for accepted courses. Grade 4 English rendering continues locally, with a follow-on covering the two added Pakistan Studies units after the existing English worker releases its lock. No distribution clearance has been recorded.

## 21 December reconciliation

Counts are a point-in-time snapshot. A pending job is admitted and unfinished. A held source needs review before generation, and a held English source would normally have two voice jobs. Generated and registered counts are separate. Grades 1–3 registrations below use historical evidence from their review checkpoints because those classroom databases were offline. The Grade 4 registrations were counted in the disposable review database.

| Grade / language | Generated | Technical validation evidence | Registered | Eligible unfinished | Held sources |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 / English | 238 | 238 historical | 238 last confirmed | 0 | — |
| 1 / Pashto | 79 | 79 historical | 79 last confirmed | 0 | 15 Islamiyat exceptions |
| 1 / Urdu | 16 | 16 historical excerpt checks | 16 last confirmed | 0 approved jobs | Production voice hold |
| 2 / English | 216 | 216 historical | 216 last confirmed | 0 | 14 religious |
| 2 / Pashto | 79 | 79 manifest technical passes | 53 last persisted registration count | 4 | 15 |
| 2 / Urdu | 0 | 0 | 0 | 0 | 20 |
| 3 / English | 224 | 224 historical | 224 last confirmed | 0 | 25 religious |
| 3 / Pashto | 73 | 73 manifest technical passes | 60 last persisted registration count | 3 | 25 religious |
| 3 / Urdu | 0 course tracks | 0 course tracks | 0 | 0 | 29 |
| 4 / English | 242 | 236 on completed validation snapshot | 236 | 6 | 10 religious |
| 4 / Pashto | 43 | 43 manifest technical passes | 43 | 39 | 25 |
| 4 / Urdu | 0 | 0 | 0 | 0 | 18 |

The 42 existing Grade 4 Pashto recordings and segment caches were recovered. Before restarting the worker, the recreated 82 admitted and 25 held rows matched the frozen queue byte for byte. Fifteen of those holds require reviewed spoken number forms and ten require religious wording review. The resumed pinned CLI produced and registered another track. Grade 4 Bella and Adam are rendering the two added Pakistan Studies units. Grade 2 and Grade 3 Pashto retries are scheduled behind the active Grade 4 CLI lane, gated on exact saved admission matches and existing pause markers. Offline databases can defer registration of newly completed tracks. Earlier logs include segment timeout failures for Grades 2–3. No Grade 4 Pashto failures were logged in the checked manifest run.

Technical validation and local playback do not establish native-listening or release approval. No new human approval was recorded this session. Preserve existing internal review approvals, source-level holds, rights clearance requirements and the two Grade 2 Arabic recitation holds. Do not treat Urdu excerpts as production course tracks.

## Autonomous checkpoint update

Grade 4 English reached 248 generated, validated and registered tracks out of 248 eligible Bella and Adam jobs. Pashto reached 45 generated, validated and registered tracks out of the 82 admitted jobs. The original CLI worker remains active. The Urdu reading lab raised the Grade 4 script total to 262 and the Urdu voice-hold count to 21. No new native-listening, religious or distribution approval was recorded.

## 22 December recovery

The live Grade 4 worker and manifests survived the interruption. The disposable database confirmed 248 English and 74 Pashto tracks registered, matching the generated technical-pass manifests. Eight of 82 admitted Grade 4 Pashto jobs remained. English had no eligible backlog, and the writing studio added three Urdu scripts to the experimental-voice hold (24 Urdu sources held). Grade 2 and Grade 3 retries remain behind the active queue, subject to exact admission checks. No new approvals were recorded.

The final classroom bundle has 271 exact-source script entries after adding First Revelation. Its six new English and Pashto sources are held for religious wording review. The previously admitted Pashto queue is unchanged.

## Closure batch reconciliation

The current Grade 4 curriculum has 304 exact-source rows. The 133 eligible English sources correspond to 266 Bella and Adam jobs. Eighteen jobs from the new nonreligious units entered the single English lane. Pashto preflight admitted 91 rows and held 31. The 82 admitted rows on the active frozen queue were preserved byte for byte per row, and nine new source-matched rows are queued behind the existing Pashto and recovery workers. Thirty-three Urdu sources remain on voice hold, and 16 English and 16 Pashto Islamiyat sources remain on religious wording hold. The Pashto preflight held count includes the latter 16. No new native-listening or distribution approvals were recorded.

The final 62-unit source queue contains 310 rows. The Urdu Life Skills units account for six additional Urdu sources, increasing its voice hold to 39. The pinned renderer, existing manifests and the source-hash admission semantics were preserved.

The Grade 4 review database and manifests agreed on 266 generated, validated and registered English tracks and 76 Pashto tracks at snapshot time. Of the 91 admitted Pashto jobs, 15 remained, including the nine new queued jobs. Earlier-grade manifests and registration evidence remain as in the prior reconciliation.

## Pakistan Studies and Islamiyat checkpoint

The Grade 4 bundle has 352 exact-source scripts. Its 136 admitted English sources imply 272 Bella and Adam jobs, including six jobs from the new Pakistan Studies unit. At the reconciliation the review database held 266 validated English and 84 validated Pashto registrations. The additional English queue is running. Pashto preflight admitted 93 rows and held 50, retaining all 91 existing admitted rows. Two additional Pakistan Studies rows are queued behind the existing OmniVoice worker, and one numerical-normalisation case remains held. At snapshot the total eligible Pashto backlog was nine. The six new Islamiyat units are under religious narration holds, with 34 English and 34 Pashto religious sources in the complete bundle. All 39 Urdu scripts remain held. No new human approval or public distribution occurred.
