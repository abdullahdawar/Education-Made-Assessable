# Private narration listening queue

Run python3 scripts/narration-role-audit.py LAB_PATH output/local/role-review.json with the existing phonics-quality-28-v2 directory and an unused output path. The private ledger contains full source sentences, candidate tags, clause offsets and exact source and audio SHA-256 values. Snapshot digest f938e2d4b82eb9b77392c31cb4571f8c0b86715d8c4a367d2690e7ec4d5da4fb. Each of 1,748 saved tracks matched the current lesson and MP3 bytes. No renderer or registration changes.

|Grade|Bella|Adam|OmniVoice|English listening candidate|Pashto listening candidate|
|---|---:|---:|---:|---|---|
|1|119|119|79|english-01/lesson-1|science-01/lesson-1|
|2|108|108|82|compose-edit/practice|animal-features/compare|
|3|112|112|76|connect-actions-and-ideas/before-during-after|animal-groups-and-life-cycles/topic-2|
|4|136|136|93|book-groups-and-revision/chair-listen-and-build|earth-structure-and-crust-movement/count-and-check-a-pattern|
|5|89|89|72|balanced-arguments/claims-and-reasons|adaptations-and-diet/habitat-features|
|6|96|96|26|argument-and-listening/read-and-notice|blocks-and-subroutines/lesson-1|

The inventory lists 47 unmatched Pashto sources, 152 held Pashto and 162 held English source entries. The 22 held English voice slots are a separate breakdown. Outside policy: 72 Pashto and 27 English. Urdu tracks excluded. Review source tags manually. Sound in physics is not a phonics instruction. An instruction to read aloud differs from a passage to model. In Grade 1 English distinguish the alphabet names, the article in “A cat sat” and the sounds in “map”. The Grade 3 spelling lesson hear-decode-check-words/choose-the-spelling is another priority. Preserve connected prose and use punctuation only as a phrasing hint. Leave thinking time for explicit learner turns, not every sentence.

The three v2 WAV hashes matched. Bella 5.035 s, peak 0.715, four detected pauses. Adam 4.139 s, peak 0.847, one pause. Peshawari 5.140 s, peak 0.500, two edge silences. Both English scripts explicitly distinguish A and B names from æ and b sounds. The Pashto sample uses the name سین and a contextual word, not isolated phoneme control. No listening approval inferred.

Compare one original and one separately stored candidate per voice using only pinned Kokoro FP32 af_bella and am_adam and the existing OmniVoice Peshawari configuration. Check letter names, vowel quality, a short voiced stop without an added vowel, stress, connected rhythm, question intonation and response time. Require owner listening and native Peshawari review before any replacement. Preserve original hashes and all religious, rights and publication holds.

## Grade 1 phonics annotations

Run python3 scripts/grade1-phonics-cues.py --test then python3 scripts/grade1-phonics-cues.py output/local/role-review.json output/local/g1-phonics-cues.json. The seven source sentences use zero-based Unicode offsets, exclusive end. Explicit targets are listening prompts, not pronunciation proof. The alphabet row marks A and B only. The map example separates three sounds; the article and the named letter in the same sentence have different roles. The cap instruction is adult guidance, not a request to repeat the entire sentence. Three tests passed including a science sound negative case.

Source g1-english/english-01/lesson-1 en 7a8dd806c66f3f60d752a1158946c93afd500fbe4992249a3193cddb116fe59c. Adam e1e7a630723e33619ee3b70066b4b39c07fd51beaacf9dabe2f559dfb76d146c. Bella 8583cd4118d0e43d87910e77b32e634e9e6edbe019b0020e17221973bb9f060d. Private annotation digest 210368b611072a967f2464398f3f3c438860b7d11cfa29a28b20544bf54af52f. No isolated B sound is prescribed in this passage. Do not add one. Peshawari requires its own source and native review. No new synthesis or approval.

Run python3 scripts/context-cues.py --test and python3 scripts/context-cues.py with the pinned private ledger and fresh output path. The 1,748-track queue retains sentence-level review flags and isolates j, g and dge in Grade 3 hear-decode-check-words/choose-the-spelling. Compare the original Bella and Adam readings separately against a connected same-voice trial of the exact first sentence. Listen for the shared sound in context, a natural list cadence and emphasis on the final jam. Reserve response time for the subsequent exercise. Do not add spoken letter names. Pashto needs separate native review. No trial rendered or approved here.

Run scripts/compare-cues.py with the Lab virtual environment from the Lab directory, passing the absolute source worktree path. Requires a fresh source-comparison directory. Eleven private WAVs completed muted afplay checks. Grade 1 science Pashto used contextual OmniVoice. Grades 2–6 used both pinned Kokoro presets on the first sentence of the listed candidates, with Grade 3 using choose-the-spelling. Grade 2 and 4 added two and one seconds respectively for learner action. Manifest links full original tracks, not time-aligned excerpts. Compare by ear before any replacement.
Run scripts/compare-pashto.py and scripts/listen-context.py from the Lab as for compare-cues.py. Five contextual pbu clips passed muted playback and hash checks. Grades 2–6 durations: 3.06, 3.19, 5.12, 4.82 and 5.26 seconds. Grades 4 and 6 include three and two seconds for learner action. Native review pending.
