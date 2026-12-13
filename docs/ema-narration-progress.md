# EMA narration progress across Grades 1–3

This checkpoint records local pipeline progress on 13 December 2026. Source entries, encoded recordings, classroom registration and native-language approval are tracked separately.

| Grade | English | Peshawari Pashto | Pakistani Urdu and religious holds |
| --- | --- | --- | --- |
| 1 | All 238 eligible Bella/Adam recordings match current lesson hashes. The 40 gaps remain held for voice quality or mixed script. | 79 admitted recordings are preserved. | 16 recorded Urdu excerpts remain experimental. The 15 Islamiyat exceptions remain held. |
| 2 | 108 eligible source passages make 216 Bella/Adam jobs, prioritised by course. The twelve-unit English course and 43 recordings were imported into a separate review profile. Four first-unit clips passed browser playback and served-hash checks. Existing classroom data was preserved. | 84 scripts remain in normalization review. | 20 Urdu scripts remain on voice hold, 28 Islamiyat scripts on religious wording review and two Arabic passages on qualified recitation hold. |
| 3 | All 35 Mathematics and 36 English lesson passages are queued for both Bella and Adam. Both voices passed frontend playback at 390px and 1440px. | 35 Mathematics sources remain on normalization review. Script preflight passed 32 and flagged three for decimal, numeral and mixed-script handling. | Grade 3 Urdu has no authored sources yet. Prior voice, rights and religious holds apply. |

Latest measured local snapshot. Grade 2 had **46 encoded recordings**, 1,682.70 audio seconds, 13,494,248 bytes and 1,016.99 seconds of recorded synthesis time. Grade 3 had **54 encoded recordings**, 1,616.68 audio seconds, 12,971,976 bytes and 1,004.46 seconds of recorded synthesis time, with 52 classroom registrations. English queues continue locally. A four-clip Grade 3 diagnostic sample across both voices found no silence of at least 1.5 seconds below −45 dB and peaks from −3.8 to −3.3 dB. Pronunciation, phrasing and native-language approval remain open.

The render configuration uses one Kokoro worker per active grade queue. During concurrent runs the two worker processes each used roughly four logical CPU cores on the 16-logical-CPU, 32-GiB review host. The two checkpoints represent about 1.6 seconds of encoded audio per logged second of synthesis per worker. That measurement does not include validation, import or cooldown. Keep two workers as the observed concurrent configuration while checks are running.

[Grade 2 local audio preview](http://127.0.0.1:5296/units/1) · [Grade 3 Mathematics classroom](http://127.0.0.1:5197/courses/15) · [Grade 3 launcher and hold details](grade-3-narration-review.md)
