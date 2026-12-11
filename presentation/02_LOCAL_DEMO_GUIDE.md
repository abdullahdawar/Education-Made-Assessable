# Product demo · 10–15 minutes

Use the fresh Chrome learner for steps 1–5. Switch to the one-test learner for step 6.

| Time | Page and action | Explain and expect | Fallback |
| --- | --- | --- | --- |
| 1 min | [Homepage](http://127.0.0.1:5193/), select Grade 1 | Grade selection opens the subject directory | Use the direct Grade 1 link |
| 1 min | [Subjects](http://127.0.0.1:5193/grades/1), show all six and choose Mathematics | A course is a subject for this grade | Open the [Math course](http://127.0.0.1:5193/courses/3) |
| 2 min | [Counting](http://127.0.0.1:5193/units/23#lessons), read with the illustration and switch to پښتو and back | Same activity goal, swapped text and RTL. Show the proposed Peshawari version separately in the Lab | Use rehearsal screenshot under `output/local/presentation/screenshots` |
| 2 min | In Counting choose Bella, play, pause, switch to Adam and play | Pre-rendered protected media and narrator preference | Use the prerecorded meeting backup |
| 2 min | [Activities](http://127.0.0.1:5193/units/23#activities), complete one round. Open a [worksheet](http://127.0.0.1:5193/units/23#homework) | Activity feedback and printable English/Pashto resources | Open any first-unit worksheet in another subject |
| 3 min | Open **unlock learner**, return to [Math](http://127.0.0.1:5193/courses/3) and point out locked Number names. Open [Counting Tests](http://127.0.0.1:5193/units/23#assessments), start a test different from the completed one, answer an objective item and submit | Show awarded and pending marks. Return to Math and open [Number names](http://127.0.0.1:5193/units/24) | Use the verified browser log and reset the demo learner afterward |
| 1 min | Return to [Math](http://127.0.0.1:5193/courses/3), scroll to **Cumulative examinations** | Two distinct course exams are separately tracked and do not grant unit progression | Show the exam list via the API reference |
| 1 min | [Peshawari Lab](http://127.0.0.1:8766/peshawari-review.html) and [status](05_CURRENT_STATUS.md) | Written direction, classroom rollout phase and private voice review | Open the written language standard |

The reset command rotates only the dedicated browser profile. Replaying the already completed test leaves Number names locked. That behavior was exercised in the browser suite.
