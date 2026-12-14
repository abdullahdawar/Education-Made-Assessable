# Grade 1 OmniVoice native-listening review

Open the [private Narration Lab](http://127.0.0.1:8766/grade1-omnivoice-review.html) and select a subject, unit and topic. Listen once as a learner, then listen again while following the current Pashto text. Save the five checks and decision on the recording itself. Enter reviewer initials and timestamped details for each concern. Export decisions as JSON to retain a copy outside the browser. A technical pass leaves native listening pending.

| Check | Pass when |
| --- | --- |
| Pronunciation | The speaker says words, numbers, names and subject terms correctly. |
| Intelligibility | A six-year-old can follow the speech at normal speed. Pauses and joins leave words clear. |
| Natural Peshawari accent | Stress, vowels and phrasing sound natural to a native Pakistani Peshawari listener. |
| Vocabulary simplicity | Phrases are familiar to children, and necessary academic terms have simple explanations. |
| Narration accuracy | The audio follows the displayed lesson without omissions, repetitions, substitutions or invented words. |

For a flagged track, record the subject, unit, topic, timestamp, text heard, expected wording or pronunciation, and the proposed correction. Keep all 15 [Islamiyat exceptions](grade-1-islamiyat-narration-exceptions.md) in qualified review.

## Re-render one flagged track

After the active batch has finished, the approved CLI can generate a single private candidate using a separate manifest and asset root. This preserves the classroom copy and gives the reviewer both versions for comparison. Use the exact subject, unit and section from the exported record. The example identifiers below are a sample, not a repair request.

```sh
work=output/local/grade1-omnivoice
repair=$(mktemp -d "$work/repair.XXXXXXXX")
../../Narration-Lab/.venv/bin/python narration/generate.py "$work/import.json" \
  --lab ../../Narration-Lab --assets "$repair" --manifest "$repair/track.json" \
  --grade 1 --language ps --pashto-queue "$work/queue.json" \
  --subject mathematics --unit maths-04 --section lesson-1
../../Narration-Lab/.venv/bin/python narration/generate.py "$work/import.json" \
  --lab ../../Narration-Lab --assets "$repair" --manifest "$repair/track.json" --validate-only
```

Compare the audio hash and listen to the candidate. With the same seed and source an identical defect may recur. If the source itself needs a wording fix, first review the correction and update the affected note, PDF and source-hashed queue entry before generating. Keep the classroom copy in place until the candidate passes native listening and source verification. A listening approval does not grant distribution rights.
