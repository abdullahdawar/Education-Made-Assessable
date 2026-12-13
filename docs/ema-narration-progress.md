# EMA narration progress across Grades 1–3

This checkpoint records local pipeline progress on 13 December 2026. Source entries, encoded recordings, classroom registration and native-language approval are tracked separately.

| Grade | English | Peshawari Pashto | Pakistani Urdu and religious holds |
| --- | --- | --- | --- |
| 1 | All 238 eligible Bella/Adam recordings match current lesson hashes. The 40 gaps remain held for voice quality or mixed script. | 79 admitted recordings are preserved. | 16 recorded Urdu excerpts remain experimental. The 15 Islamiyat exceptions remain held. |
| 2 | 108 eligible source passages make 216 Bella/Adam jobs, prioritised by course. Four first-unit clips passed hash and playback checks in a separate review profile. Existing classroom data was preserved. | 84 scripts remain in normalization review. | 20 Urdu scripts remain on voice hold, 28 Islamiyat scripts on religious wording review and two Arabic passages on qualified recitation hold. |
| 3 | All 35 Mathematics English passages are queued for both Bella and Adam. Both voices passed frontend playback at 390px and 1440px. | 35 Mathematics sources are prepared and remain in normalization review. | Grade 3 Urdu has no authored sources yet. Prior voice, rights and religious holds apply. |

At the first consolidated measurement, Grade 2 had **20 encoded recordings** totaling 690.98 seconds and 5,542,000 bytes, produced in 429.69 seconds of recorded synthesis time. Grade 3 had **18 encoded recordings** totaling 656.40 seconds and 5,264,088 bytes, produced in 422.66 seconds of recorded synthesis time. Five Grade 3 tracks were registered at that measurement. The two queues continue locally. These snapshots are measured manifest totals; failed and pending work can change between batches. No native-language or public distribution approval was granted.

The render configuration uses one Kokoro worker per active grade queue. During concurrent runs the two worker processes each used roughly four logical CPU cores on the 16-logical-CPU, 32-GiB review host. The two checkpoints represent about 1.6 seconds of encoded audio per logged second of synthesis per worker. That measurement does not include validation, import or cooldown. Keep two workers as the observed concurrent configuration while checks are running.

[Grade 2 local audio preview](http://127.0.0.1:5296/units/1) · [Grade 3 Mathematics classroom](http://127.0.0.1:5197/courses/15) · [Grade 3 launcher and hold details](grade-3-narration-review.md)
