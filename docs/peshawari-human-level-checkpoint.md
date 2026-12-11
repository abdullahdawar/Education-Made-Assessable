# Peshawari human-level narration checkpoint

The owner subsequently approved the tested OmniVoice configuration. See the [vocabulary review and approval record](peshawari-vocabulary-review.md) for current decisions.

Starting application commit `cf918e47363e1298c455c324d4d843ac1af3b2f9` on `feature/presentation-readiness`. The owner rejected the prior eSpeak diagnostics as speech candidates. The approved written language and classroom contents remain in place.

- [Human-Level Narration Development Lab](http://127.0.0.1:8766/peshawari-human-level.html) opens the 81-prompt private comparison and blind-listening workflow. In the Lab, open Roots and stems for the historical controls. To run a blind session, have an operator select the passage and files, enter a pseudonymous native reviewer ID, then start blind mode before handing the screen to the reviewer.
- [Native-speaking adult recording package](../narration/peshawari-recording/README.md) includes consent, first session prompts, 85-prompt script and metadata. No matching human reference has been provided or authorized. Audio selected in the Lab stays in the browser. Retain signed consent outside the served directories.
- [Engine, failure analysis and budget](peshawari-human-level-narration.md) documents the shortlist and funding assumptions. New model and codec weights, sample audio and local reviewer data stay outside Git.
- CPU trial complete. Roots and stems (14.120 s audio in 188.75 s wall) and held-out-01 (4.280 s in 62.18 s wall) were decoded and played in Chromium. Desktop and mobile browser runs passed blind label/source hiding, playback, private export and reviewer recommendation. Six Python tests passed. No generation job remains.
- The next decision is a side-by-side native listening session using the matched first passage and unseen prose. Study systematic phonetic errors before adaptation. No paid compute or classroom rollout has begun.

From the V2 worktree:

```sh
bash scripts/ema-demo.sh lab-start
python3 -m unittest discover -s narration -p 'test_peshawari*.py'
python3 narration/peshawari_acceptance.py /private/path/to/blind-listening.json
# Local trial only, with the pinned CPU build and both checksum-verified weights already installed.
../../Narration-Lab/.venv/bin/python narration/omnivoice_trial.py --passage roots-and-stems --passage held-out-01
```

The native engine build and its GGUFs reside in the independent Lab at `models/pashto/omnivoice-research`. The blind Lab page and JS are `peshawari-human-level.html` and `peshawari-human-level.js`. The research adapter writes `configuration/peshawari-omnivoice.json` after decoding each completed candidate. The production narrator registry has no OmniVoice import or generation profile.
