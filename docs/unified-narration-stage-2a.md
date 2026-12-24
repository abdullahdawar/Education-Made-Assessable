# Stream A Stage 2a narration checkpoint

The running [unified classroom](http://127.0.0.1:5626/) had 1,755 registrations at the audit snapshot. A read-only query of its narrator configuration joins matched the inventory by grade and language. Grade 6 English has all 192 recordings in the unified profile. The older standalone Grade 6 English import failure does not require synthesis or a change to the unified database.

| Grade | Bella | Adam | OmniVoice Pashto | Experimental Urdu |
| --- | ---: | ---: | ---: | ---: |
| 1 | 119 | 119 | 79 | 16 |
| 2 | 108 | 108 | 82 | 0 |
| 3 | 112 | 112 | 76 | 0 |
| 4 | 136 | 136 | 93 | 0 |
| 5 | 89 | 89 | 72 | 0 |
| 6 | 96 | 96 | 17 | 0 |
| **Total** | **660** | **660** | **419** | **16** |

## Recovery and continuation

The existing private refresh recovered new source-matched recordings without changing learner data. A separate copy of the snapshot retained the same 1,755 tracks after checking source and MP3 hashes. It logged 779 duplicate or alternate entries and 126 held or nonclassroom records. The revised inventory distinguishes 99 written-only presentations outside narration policy, 416 held sources and 56 unmatched sources. The 416 holds comprise 388 religious, recitation or Urdu sources, 11 English lesson sources outside the completed Grade 1 eligibility-filtered batch, 16 Grade 4 Pashto number-form holds and one Grade 2 religious citation hold.

- **Grade 2 Pashto.** Science / Animal Features / `investigate` matches the prior admission at SHA-256 `e1b5d848b705d69c93d1d1a9fda8776f30dfc1441a1295de90303afaaebac9fa`. The previous failure ledger lists it twice and has no current manifest entry. Retry this one with existing cache segments when the shared Pashto renderer is free. Pakistan Studies / Repair and Fairness / `model` remains under qualified religious citation review.
- **Grade 4 Pashto.** Eleven Mathematics and five Pakistan Studies passages require spoken-number editorial preparation before admission. The private admission ledger records the exact source hashes and numbers. Time and timetable examples need contextual spoken forms for clock notation.
- **Grade 6 Pashto.** 17 of the 72 admitted tracks were registered at snapshot time. The existing worker continues the 55 remaining jobs. Periodic registration remains enabled. No new concurrent renderer was started.

Private evidence lives under `output/local/unified-narration-audit` in the Grade 6 worktree. The frozen manifest and inventory remain local. Use the existing unified narration refresh for future source-matched registrations. Native listening, qualified religious review, Urdu production voice approval and distribution clearance remain separate gates.

## Learner-entry audit

The disposable loopback profile used the frozen manifest and the current curriculum. The suite exercised all 29 courses with recordings. It checked all 1,441 accessible track endpoints for bytes, SHA-256, MIME type, private cache headers and single-byte ranges. It confirmed the Grade 1 progression hold for the other 314 registered tracks by checking that later-unit narration returned 403. It did not bypass the hold. Normal two-submission progression unlocked units in the other grades. Actual later-unit playback passed in 23 courses for English and 16 courses for Pashto. The audit profile shut down afterward. Live learner data was not used for test submissions.

One new Grade 6 Pashto track registered after the audit snapshot. A read-only count of the live registry then matched the refreshed inventory at 1,756 tracks. Its media and source hashes passed the normal refresh checks. It is outside the frozen browser audit. Grade 6 has 54 still-pending jobs at that later reading.
