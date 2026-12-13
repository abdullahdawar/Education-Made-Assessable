# EMA narration progress across Grades 1–3

This checkpoint records local pipeline progress on 13 December 2026. Source entries, encoded recordings, classroom registration and native-language approval are tracked separately.

| Grade | English | Peshawari Pashto | Pakistani Urdu and religious holds |
| --- | --- | --- | --- |
| 1 | All 238 eligible Bella/Adam recordings match current lesson hashes. The 40 gaps remain held for voice quality or mixed script. | 79 admitted recordings are preserved. | 16 recorded Urdu excerpts remain experimental. The 15 Islamiyat exceptions remain held. |
| 2 | All 216 Bella/Adam recordings from 108 eligible passages were generated and registered in a separate review profile covering English, Mathematics, Science and Pakistan Studies. Four first-unit clips passed browser playback and served-hash checks. Existing classroom data was preserved. | 84 scripts remain in normalization review. Script preflight passed 83 and flagged one numeral beyond the existing reviewed vocabulary. | 20 Urdu scripts remain on voice hold, 28 Islamiyat scripts on religious wording review and two Arabic passages on qualified recitation hold. |
| 3 | All 190 Bella and Adam recordings from 35 Mathematics, 36 English and 24 Science passages are generated, validated and registered. Both voices passed frontend playback at 390px and 1440px in each course. | All 59 Mathematics and Science sources remain on normalization review. Script preflight passed 56 and flagged three for decimal, numeral and mixed-script handling. | Grade 3 Urdu has 29 validated source hashes under the voice and output-rights hold. Prior religious holds apply. |

Recovered after the session interruption. Both English workers had stopped after completing their eligible queues. Grade 2 produced 7,581.95 audio seconds in 4,001.25 logged synthesis seconds, using 60,809,376 bytes. Grade 3 Mathematics, English and Science produced 6,471.27 audio seconds using 51,906,920 bytes. The 48 Science recordings accounted for 1,587.91 audio seconds and 12,738,240 bytes. There are no pending or unresolved failed jobs in these completed English scopes. A four-clip Grade 3 diagnostic sample across both voices found no silence of at least 1.5 seconds below −45 dB and peaks from −3.8 to −3.3 dB. Pronunciation, phrasing and native-language approval remain open.

The render configuration uses one Kokoro worker per active grade queue. During concurrent runs the two worker processes each used roughly four logical CPU cores on the 16-logical-CPU, 32-GiB review host. The two checkpoints represent 1.69–1.89 seconds of encoded audio per logged second of synthesis. That measurement does not include validation, import or cooldown. Keep two workers as the observed concurrent configuration while checks are running.

[Grade 2 local audio preview](http://127.0.0.1:5296/units/1) · [Grade 3 Mathematics classroom](http://127.0.0.1:5197/courses/15) · [Grade 3 launcher and hold details](grade-3-narration-review.md)

The compatible Pashto renderer still requires a source-matched Grade 1 allowlist. A text preflight pass does not admit a Grade 2 or Grade 3 source. Urdu generation remains stopped pending voice quality and output-rights review.

To measure current English render progress, run `python3 narration/english_queue_progress.py output/local/grade3-review/narration-queue.json output/local/grade3-review/english-tracks.json` from the Grade 3 checkout. The command joins current planned sources to rendered files by lesson and source hash. Classroom registration and educator approval are verified separately.

## Private narration evaluations

Peshawari Pashto uses the same pinned OmniVoice CPU CLI and voice settings as the previously admitted Grade 1 recordings. Its separate excerpt evaluator verifies assets and fingerprints the reviewed input without changing classroom admission. Grade 2 and Grade 3 still require native wording review and source-matched admission. Verify non-commercial conditions and obtain any additional licence required before broader distribution. [Pashto hold analysis](peshawari-narration-admission-review.md) · [Playable Lab evaluations](http://127.0.0.1:8766/samples/grade3-pashto-evaluation/index.html)

Pakistani Urdu has five technically checked local Fasih v2 evaluation clips. The tests reproduced the engine silently dropping raw Urdu digits. A separate preflight now requires explicit reviewed spoken forms and preserves both the original source hash and draft speech hash. Native pronunciation, production output rights and speaker clearance remain open. [Urdu hold analysis](urdu-narration-admission-review.md) · [Playable Lab evaluations](http://127.0.0.1:8766/samples/urdu-grade3-review/index.html)
