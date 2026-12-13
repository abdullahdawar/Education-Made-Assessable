# Peshawari vocabulary and OmniVoice approval

The [OmniVoice integration checkpoint](grade-1-omnivoice-integration-checkpoint.md) now tracks the use of these passages as part of complete topics in the isolated Grade 1 classroom.


## Recorded decisions

| Area | Status |
| --- | --- |
| Peshawari Pashto dialect and written direction | Owner approved |
| OmniVoice Peshawari narration engine and tested configuration | Owner approved for EMA's Pashto workflow |
| Grade 1 plain vocabulary | Ten representative passages pending owner review |
| Mangal, PakhtoVoice Orpheus and eSpeak speech | Retired from consideration for classroom narration. Historical Lab recordings remain available. |
| Wider distribution | Pending use-specific rights confirmation and the normal classroom release workflow |

The [Lab vocabulary review](http://127.0.0.1:8766/peshawari-vocabulary.html) compares exact previous excerpts with proposed child-facing text and new audio. These are excerpts from the earlier notes, with three Mathematics, three Science, two Pakistan Studies and two Islamiyat examples. English and Urdu remain outside this vocabulary trial. No changes have been made to current classroom content.

## Approved OmniVoice configuration

The existing runner uses Northern Pashto `pbu`, model and codec `Q8_0`, GGUF revision `017094167b5c9ed565a5076ac9b3b93c5ecf5c73`, and CPU runtime `a650381a67905fd6ad08b323ed026b042a07b623`. Generation retains seed 721, 32 steps, the automatic voice condition without a reference clip or style instruction, and WAV output at 24 kHz mono. This preserves the tested voice condition. It does not assert identical timbre across passages. Each recording is generated from the exact simplified text displayed in the Lab. The manifest binds text SHA-256, settings, audio SHA-256 and measured duration.

The upstream model card states CC BY-NC for the pretrained model and Apache-2.0 for its code. The GGUF distributor explicitly identifies the converted weights as CC BY-NC 4.0. Owner approval is the linguistic decision. Before broader distribution, confirm the terms for the weights, proposed use, attribution, speaker/underlying data and generated audio. Keep this review local while those questions are open. [Upstream model terms](https://huggingface.co/k2-fsa/OmniVoice#license) · [GGUF conversion terms](https://huggingface.co/Serveurperso/OmniVoice-GGUF#license)

## Editorial rules

- Start with an action or an object children know. Give one instruction per sentence. Prefer wording a Pakistani Pashto-speaking family would recognize, and review regional alternatives in context.
- Keep necessary subject words. For example, show adding groups before introducing جمع, or show removing and counting what remains before naming تفریق. Keep scientific qualifiers, mathematical values, place names and religious meaning. Islamiyat explanations use Pashto narration and keep Arabic recitation separate.
- The [terminology glossary](peshawari-pashto-terminology-glossary.json) holds draft Grade 1 examples alongside existing terms. Use them as shared guidance after review. Apply phrases in context and retain the child's reasoning task.
- Use the same approved localized note body for on-screen teaching and narration. Preserve visual notation in worked examples. When notation needs a spoken rendering, document the expansion and check for equal values and operators.
- Review worksheet directions, assessment instructions, question stems, activity prompts and interface strings against the same glossary. Preserve question types, answer equivalence, marks, assessment difficulty, activity rules and progression. Keep English and Urdu target-language passages intact.
- After vocabulary approval, make source changes by unit, regenerate only the affected Pashto PDFs, verify RTL typography, and check every changed assessment and activity. Reconcile source hashes before any narration import. Existing classroom media and progression rules continue to operate during review.

Use the Lab to approve individual wording or request a change. Feedback is saved in the local browser and can be exported. Approval in this comparison page does not apply text or publish audio to the classroom.
