# Grade 5 initial implementation

The dedicated Grade 5 classroom is on [port 5499](http://127.0.0.1:5499/grades/5), using API port 8499 and the disposable `grade5-initial-qa` profile. Development started from Grade 4 source checkpoint `6d53817` in a separate worktree while the remaining Grade 4 acceptance work continued.

| Course | Implemented opening unit | Initial evidence |
| --- | --- | --- |
| [Mathematics](http://127.0.0.1:5499/courses/29) | Tenths and Hundredths | Three lessons covering digit value, regrouping and nearest-whole rounding. Uses 5Np.01, 5Np.04 and 5Np.05 from the Stage 5 curriculum excerpt. |
| [English](http://127.0.0.1:5499/courses/27) | Evidence and Inference | Three English-only lessons using original narrative, notice and report texts. The three mapped objectives are EMA labels. |
| [Science](http://127.0.0.1:5499/courses/31) | Water Particles and Changes | Three bilingual lessons covering the particle model, evaporation and condensation, with a classroom comparison. Uses 5Cm.01 and 5Cc.01 from the Stage 5 framework. |

The 3-unit import contains 9 lessons, 3 diagrams, 21 interactive rounds, 5 notes PDFs, 35 homework PDFs, 9 private unit forms and 15 exact-source narration candidates. Live browser verification at 390, 768 and 1440 px covered the three activities, feedback, replay, PDF delivery, language, RTL and assessment confidentiality. There is one unit per started course. Multi-unit unlocking and cumulative papers are still to be implemented here. No narration has been generated or registered for this Grade 5 profile.

## Next authoring scope

| Course | First independently verifiable scope to map |
| --- | --- |
| Urdu | Use the adopted Grade V baseline to map speaking, reading and writing from original Pakistani Urdu materials. Review the 2026 edition crosswalk before changing the 2020 programme baseline. |
| Pakistan Studies | Inspect the Grade V rows of the federal Social Studies framework for geography, citizenship and historical evidence. Use official tables and original schematics in print. |
| Islamiyat | Use the Grade V rows of the selected provincial curriculum, with qualified review for translations, quotations and teacher-observed Nazra. Maintain narration holds. |
| Computing | Use the five Cambridge strands and clearly labelled EMA goals while verifying public Stage 5 examples. Start with event-driven bounded programs. |

References: [Mathematics Stage 5 framework excerpt](https://aiisgambia.org/assets/curriculum/Year5maths.pdf#page=2), [Science Stage 5 framework](https://anancambridge.com/cam/Primary/0097%20Primary%20Science%20Curriculum%20Framework%202020_tcm142-592534%20%286%29.pdf#page=32), [Cambridge English programme](https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-primary/curriculum/english/), [Federal Social Studies Grade IV–V](https://www.mofept.gov.pk/SiteImage/Misc/files/SNC%20Social%20Studies%204-5.pdf), [Punjab curriculum listing](https://pectaa.edu.pk/curriculum-compliance/) and [Cambridge Computing programme](https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-primary/curriculum/computing/).

## Seven-course classroom checkpoint

| Course | Implemented units | Lessons | Rounds | Notes PDFs | Homework PDFs | Private forms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Mathematics](http://127.0.0.1:5499/courses/29) | Tenths and Hundredths, Decimal Scale Machines | 5 | 14 | 4 | 28 | 6 |
| [English](http://127.0.0.1:5499/courses/27) | Evidence and Inference, Balanced Arguments | 5 | 14 | 2 | 14 | 6 |
| [Science](http://127.0.0.1:5499/courses/31) | Water Particles and Changes, Dissolving and Recovery | 5 | 14 | 4 | 28 | 6 |
| [Urdu](http://127.0.0.1:5499/courses/32) | Reports and Firsthand Evidence | 2 | 7 | 1 | 7 | 3 |
| [Pakistan Studies](http://127.0.0.1:5499/courses/30) | Local Services and Evidence | 2 | 7 | 2 | 14 | 3 |
| [Islamiyat](http://127.0.0.1:5499/courses/28) | Welcoming in Madinah | 2 | 7 | 2 | 14 | 3 |
| [Computer Science](http://127.0.0.1:5499/courses/26) | Choices in Programs | 2 | 7 | 2 | 14 | 3 |
| **Total** | **10 units** | **23** | **70** | **17** | **119** | **30** |

There are ten original illustrations and 39 source-hashed narration candidates. Mathematics adds 5Np.02 and 5Np.03. Science adds 5Cc.02 and 5Cc.03. The other new units use explicitly labelled EMA objectives. Islamiyat paraphrases its historical example and supporting verse. [Sahih al-Bukhari 2048](https://sunnah.com/bukhari:2048) · [Al-Hashr 59:9](https://quran.com/59/9)

The disposable import passed for all ten units. All seven browser suites passed at 390, 768 and 1440 px. Mathematics, English and Science each verified progression between two units. Public endpoints withheld answer definitions, and Urdu and Pashto rendered RTL in applicable suites. Frontend tests (31), lint, build, Go tests, Go vet and the offline audit passed. The initial Computing harness rejected the subject slug before opening a browser. The shared harness now accepts it and the rerun passed at every width.

The [Stream B inventory](grade-5-stream-b-inventory.json) contains stable identifiers, objectives, content hashes, resource hashes, activity configurations and narration admission status. Official assessment payloads and grading definitions remain in the private import. Regenerate the private bundle from the existing Grade 5 authored sources and local private forms with `curriculum/tools/build-grade-2-review.py --grade 5 --preserve-generated`. Run the offline audit with `--grade 5`.

English has 19 eligible sources for Bella and Adam. The private Pashto admission accepted 14 sources, including five with source-bound spoken forms for numbers in Mathematics. Two English and two Pashto Islamiyat candidates remain under religious wording review. Two Urdu candidates retain the experimental voice hold. Native listening and distribution approval remain pending.

Next add the third Mathematics, English and Science units, then second units for the other four courses. Continue the formal objective crosswalk before defining cumulative scope.

The Stream B entries also record each published private form's slot and imported version. The local English manifest is `output/local/grade5-review/english-tracks.json`. The Pashto dispatcher waits for the existing Grade 4 worker, then runs the fourteen admitted jobs once through the pinned renderer. Its log is `output/local/grade5-review/pashto-dispatch.log`. The batch registers private source-matched audio against only the Grade 5 disposable profile. The committed [Mathematics speech drafts](../narration/grade5-pashto-speech-drafts.json) preserve the original written source hashes.

All 19 eligible English sources now have both Bella and Adam registered (38 tracks), and all 14 admitted Pashto sources have OmniVoice registered for experimental review. The Pashto failure ledger is empty. Source hashes and delivery metadata are recorded in the handoff. The four Islamiyat and two Urdu holds remain in effect.

Use `bash scripts/grade5-review.sh start` to restore the existing disposable classroom with loopback-only private narration enabled. The original Grade 5 process had the review flag off, so the browser initially returned no tracks despite successful imports. After restarting only the disposable profile with the review flag enabled, Bella and Adam playback passed in Computing and OmniVoice playback passed in Mathematics at 390 and 1440 px. Both manifests passed offline validation. The Pashto browser check also verified private media headers, exact lesson and audio hashes and a locked next-unit narration endpoint.

## Autonomous mandate implementation checkpoint

| Course | Units | New unit | Reference |
| --- | ---: | --- | --- |
| Mathematics | 3 | Fair Shares and Fractions | Cambridge 0096 5Nf.01 |
| English | 3 | From Story to Scene | Cambridge 0058 5Ri.08 and 5Wc.05 |
| Science | 3 | A Journey through Digestion | Cambridge 0097 5Bs.04 and 5TWSc.08 |
| Urdu | 2 | مکالمہ اور لہجہ | EMA Grade V dialogue and read-aloud |
| Pakistan Studies | 2 | Water and Settlements | EMA Grade V settlement, transport and flood evidence |
| Islamiyat | 2 | Patience and Gentle Speech | EMA Grade V character and Seerah reflection |
| Computer Science | 2 | Check and Summarise Data | EMA Grade 5 data validation and boundary testing |

The classroom has 17 units, 37 lessons, 17 original illustrations, 17 activities, 119 rounds, 29 notes PDFs, 203 homework PDFs and 51 private unit forms. The private QA audit found 493 distinct localized prompts. The full 17-unit disposable import and offline audit passed. All seven updated subject suites passed at 390, 768 and 1440 px, including ten progression transitions across the grade. The four non-Cambridge unit additions are labelled as internal objectives.

The Islamiyat unit uses a paraphrase of Anas's account. The settlement diagram is fictional and contains no official map boundaries. [Bukhari 6038](https://sunnah.com/bukhari:6038) · [Mathematics framework](https://cmapspublic2.ihmc.us/rid%3D1X1FVKBN9-26QY3DL-426X/Cambridge%20Primary%20Mathematics%20Curriculum%20Framework%200096_tcm142-592530.pdf#page=27) · [English framework](https://resources.pastpapersacademy.com/resources/curriculum/cambridge/0058-English-Curriculum-Framework.pdf#page=55) · [Science framework](https://studylib.net/doc/25677596/science-curriculum-framework0097-tcm142-592534)

The 63 narration candidates include 29 eligible English sources and 22 admitted Pashto sources. At the export snapshot, 38 English and 14 Pashto tracks were registered. Launch agents `org.ema.grade5.english-mandate` and `org.ema.grade5.pashto-review` are continuing the remaining 20 English and eight Pashto tracks using the existing manifests and caches. Eight Islamiyat language sources and four Urdu sources remain held. Refresh the [Stream B inventory](grade-5-stream-b-inventory.json) with `curriculum/tools/export-grade5-stream-b.py` after updating the private SQL metadata and offline inventory.

Grade 5 has zero course-level acceptances and zero cumulative papers at this checkpoint. Finish the remaining curriculum coverage, then write and privately validate both cumulative exams for each course. The full grade regression and Grade 6 readiness handoff are still outstanding.

## Internal closure

The [Grade 5 acceptance report](grade-5-internal-acceptance.md) and [machine-readable ledger](grade-5-completion-ledger.json) supersede the introductory checkpoints. All seven courses passed internal acceptance in the distinct `grade5-acceptance` profile on port 5505. The continuation queue is privately persisted under `output/local/grade5-acceptance`. Grade 6 remains unopened.
