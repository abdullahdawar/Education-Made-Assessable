# Peshawari Pashto language standard

The [terminology glossary](peshawari-pashto-terminology-glossary.json) and [classroom checkpoint](grade-1-omnivoice-integration-checkpoint.md) record the child-facing wording and its application to Grade 1.


The written direction is approved. Individual draft passages and terminology remain subject to educator review. This is a shared writing and narration standard for Grades 1–6. The initial review uses Grade 1 material from all six subjects.


The owner reconfirmed written approval on 7 December 2026 and rejected the speech for intelligibility. See the [pronunciation correction report](peshawari-pronunciation-correction.md).


The owner approved the tested OmniVoice Northern Pashto narration engine. The next written review concerns child-facing simplicity within the approved dialect. See the [vocabulary and licensing checkpoint](peshawari-vocabulary-review.md).

## Variety and evidence

Use the Pashto of a Pakistani primary-school classroom in and around Peshawar, with north-eastern Yusufzai as the primary linguistic reference. Treat Peshawar, Mardan, Swabi and Swat usage as a range. Primary fieldwork from Mardan and Karak identifies real phonological differences, including vowel nasality, and supports distinguishing Yusufzai from Khatak. A single colloquial preference, loanword or school convention does not establish a dialect boundary. Keep a preferred form and accepted alternatives with their attestation. [Khatak–Yusufzai field study](https://onlinelibrary.wiley.com/doi/10.1111/1467-968X.12293) · [Yousafzai and Afridi contrast study](https://pscjournal.pk/index.php/pakistan/article/view/18)

Use Tegey and Robson for grammatical paradigms, orthography and sentence construction. The Pashto Academy is the local lexicographic reference point. The Khyber Pakhtunkhwa Textbook Board is the regional curriculum and register reference. Recorded examples from research or published lessons can guide listening, while a Peshawar-area teacher provides the actual local pronunciation attestation. The supplementary Peshawari-labelled SFT dataset is text-only and can suggest contrasts for checking. It is unsuitable as an authority on child-directed register or as speech training data. [Reference grammar and its dictionary companion](https://eric.ed.gov/?id=ED399825) · [Pashto Academy](https://www.uop.edu.pk/departments/pashto-academy) · [Khyber Pakhtunkhwa Textbook Board](https://tbb.kp.gov.pk/) · [Archived KPTBB Class 1 Pashto-medium textbook catalogue](https://www.chughtailibrary.com/digital_library/repository.php?ccat_id=58&col_id=5141) · [SFT dataset documentation](https://huggingface.co/datasets/hussainshafiq/Pashto-SFT-Mixture)

A term currently marked pending is an EMA editorial proposal or retained expression. The first glossary does not claim individual term attestation from the textbook board or native-speaker approval. Collect page-level examples and speaker review during the approval round.

## Classroom writing

- Start with something a child can see or do. Use one action per short sentence. Use concrete examples before abstract definitions. Keep the explanation, worked example and question separate.
- Use polite classroom plural consistently where the teacher addresses the class, such as «وګورئ»، «واورئ» and «وشمېرئ». Use ordinary singular forms inside dialogue when the speakers address each other naturally.
- Put verbs where natural Pashto expects them. Use familiar postpositions and link clauses naturally. Compare variants such as «له … نه» and «له … څخه» in context. Treat brevity and formality as register choices until local evidence supports a dialect label.
- Keep formal vocabulary a child will meet in books, with a concrete gloss on first use. For mathematics pair «جمع» with adding to a group and «تفریق» with taking away. Maintain comparisons, qualifiers, units, number values and spelling that affect the objective.
- In science, avoid wording that changes a category or omits a qualifier. Explain a term with an observable action, such as «ټېل ورکول» and «راکاږل» before naming «قوه».
- In Pakistan Studies, preserve accurate place names and distinguish the examples children may recognize from curriculum facts. In Islamiyat, preserve established names and sacred text. Explain meaning in Pashto and route Arabic recitation to verified readers.
- Preserve English learner stimuli and Urdu examples verbatim, including their spacing and punctuation. Mark their language separately from Pashto instructional prose. Preserve assessment intent, answer equivalence, mark allocation and the unlock rule. Pashto speech experiments for language-subject instructions remain Lab-only.

## Orthography and speech

Use Pashto script with RTL layout, NFC Unicode normalization on the derived speech input, and explicit language runs for Urdu, English, Arabic, digits and equations. Protect Pashto letters and distinct yeh forms `ی، ي، ې، ۍ، ئ`. Map keyboard variants only when the context establishes equivalence. Never globally merge those characters. Keep Pashto, Urdu and Arabic source runs intact in the written lesson.

Use north-eastern /x/ and /g/ as review cues for variable ښ and ږ, with word-level confirmation. Retain their written letters. Test څ، ځ, the retroflexes ټ، ډ، ړ، ڼ, unstressed vowels, final vowel forms, loanword articulation and natural word stress. Check whole sentences for connected speech, agreement and question intonation. Reading a primary-school lesson requires slightly more space between steps than conversational speech. Preserve phrasing between steps and avoid identical pauses after every line. [Kandahari–Yusufzai field comparison](https://nja.pastic.gov.pk/journals/index.php/CA/article/download/18192/17568/19534)

Establish a reviewer-approved, source-linked pronunciation lexicon before enabling a provider. Keep printed digits and operators in content. In speech, expand validated patterns such as «له اوو نه دوه کم کړئ». Use a provider-specific phoneme mapping only when the model was trained with a compatible inventory. Review the affected phrase whenever normalization changes. Store separate hashes for written source and derived speech text, plus normalization and model versions. Revisions invalidate obsolete media without changing adjacent language tracks.

## Review artifacts and approval

The [source inventory](peshawari-pashto-grade1-audit.json) indexes and hashes all 166 lessons. It records 22 English course topics whose presentations are identical, which the educator should inspect for protected target text versus untranslated supporting instructions. The [14 review passages](peshawari-pashto-review-passages.json) cover counting, operations, geometry, living things, plants, force, community, religious instruction and English/Urdu teaching directions. The [terminology glossary](peshawari-pashto-terminology-glossary.json) covers 50 starter entries and retains per-entry status. Approved examples should include source location, reviewer role, local variety, review date and change reason.

Review the individual passages in the [private comparison](http://127.0.0.1:8766/peshawari-review.html) before editing classroom assets. Then review the remaining topic text and inventory all dependent Pashto notes, worksheets, assessments, activities and labels. Regenerate affected Pashto PDFs only and verify RTL shaping, punctuation, mixed-script ordering, line wrapping, embed fonts and worksheet/answer alignment. Keep narration approval separate from written approval. The editor, validator and speech provider should all consume shared resources rather than per-component translation rules.

### Selected terminology for the review

| English | Existing wording | Proposed wording | Alternative or explanation |
| --- | --- | --- | --- |
| Total count | شمېره | شمېر | Use عدد when referring to a particular number |
| Subtraction | کمول | کمول | Introduce تفریق alongside the familiar verb |
| Difference | توپیر | توپیر | فرق as a register alternative |
| Living things | ژوندي موجودات | ژوندي شیان | Reintroduce the formal category after concrete examples |
| Root | ریښې | ریښه | Verify جرړه with Peshawar-area educators |
| Row | لیکه | کتار | Keep لیکه for a drawn line |
| Place map | انځوریزه نقشه | نقشه | Explain that it shows places from above |
| Explain why | تشریح کړئ | ووایئ چې ولې | Keep the same requirement to give a reason |

Use `ps` for the classroom's Pashto presentation. `ps-PK` may identify Pakistani Pashto in editorial metadata when a country tag is needed. A provider's `pbu` or `ps-x-yusufzai` identifier belongs in the pinned model configuration.
