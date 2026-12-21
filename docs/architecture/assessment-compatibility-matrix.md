# Offline practice compatibility · 21 December 2026

| Input | Representation | Evidence and boundary |
| --- | --- | --- |
| Single choice, including numeric labels | Exact allowlisted string | Two public forms per unit. Unit 1 uses two public trays with independent IDs. Unit 2 uses two English practice prompts. |
| Binary choice | Two distinct option IDs | Mobile unit test with exact case. No binary form required by this course. |
| Ordered selection and repeated tiles | Dot-separated zero-based indices, preserving order and repetitions | Units 3–13 use two public rounds each. The installer checks all legal combinations and the solution against bounded choices. Server and client use the same choice IDs. |
| Written explanation or observation | Untrimmed original text, prompt index, language, unit, revision and local UUID | 34 existing lesson checks across units 2–13. Teacher review on this device only. No score, objective event, export, server submission or unlock. No simulated oral assessment. |
| Free numeric entry, multi-select sets, recordings or official examinations | No mapping in the reference assessment contract | Keep out of objective delivery. The estimate control is game input. Protected exams require separate online delivery. |

The authenticated outbox keeps the original response, course revision, form version and event UUID. Local scores are provisional. A valid submission earns practice participation even if incorrect. Only two different form IDs unlock the next unit. A repeat submission produces history without another distinct credit. Invalid, conflicting and unknown-version receipts do not count. Historical versions remain available for restore. Changing a task's meaning requires a fresh identifier or explicit credit migration.

Stream C can keep the current choice wire format for these objective forms. A future cross-device teacher queue needs an agreed response schema, reviewer access, retention, pending status, replay and amendment rules. Do not send learner prose through the choice field. Stream A must review the practice selection, language fallback and the separation of game examples from formal assessment.
