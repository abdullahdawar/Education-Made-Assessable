"""Score private blind-listening exports without changing the Pashto source."""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import re
import unicodedata

WEIGHTS = dict(intelligibility=30, pronunciation=25, dialect=15, naturalness=15, rhythm=10, teaching=5)


def words(text):
    # Ignore punctuation only. Preserve spellings, digits, diacritics and distinct yeh forms.
    text = unicodedata.normalize("NFC", text)
    return re.findall(r"[^\W_]+(?:[\u064b-\u065f\u0670][^\W_]*)*", text, flags=re.UNICODE)


def distance(expected, heard):
    row = list(range(len(heard) + 1))
    for i, left in enumerate(expected, 1):
        next_row = [i]
        for j, right in enumerate(heard, 1):
            next_row.append(min(row[j] + 1, next_row[-1] + 1, row[j-1] + (left != right)))
        row = next_row
    return row[-1]


def evaluate(entries):
    candidates = defaultdict(list)
    identifiers = set()
    for entry in entries:
        identity = (entry["reviewer"], entry["passage"], entry["candidate"])
        if identity in identifiers:
            raise ValueError("Duplicate reviewer/passage/candidate")
        identifiers.add(identity)
        expected = words(entry["expected"])
        scores = entry["ratings"]
        if not expected or not entry["heard"].strip() or set(scores) != set(WEIGHTS) or any(
            type(value) is not int or not 1 <= value <= 5 for value in scores.values()
        ):
            raise ValueError("Each scored trial needs reference words, a transcription and six 1–5 ratings")
        candidates[entry["candidate"]].append((entry, distance(expected, words(entry["heard"])), len(expected)))
    results = {}
    for candidate, trials in candidates.items():
        totals = {metric: sum(e["ratings"][metric] for e, _, _ in trials)/len(trials) for metric in WEIGHTS}
        wer = sum(d for _, d, _ in trials)/sum(n for _, _, n in trials)
        unseen = [(e,d,n) for e,d,n in trials if e["group"] == "held-out"]
        unseen_wer = sum(d for _,d,_ in unseen)/sum(n for _,_,n in unseen) if unseen else None
        listeners = {e["reviewer"] for e, _, _ in trials}
        held_by_passage = defaultdict(set)
        for e, _, _ in unseen:
            held_by_passage[e["passage"]].add(e["reviewer"])
        evidence = len(listeners) >= 3 and len(held_by_passage) >= 5 and all(
            len(reviewers) >= 3 for reviewers in held_by_passage.values())
        passing = (evidence and wer <= .10 and unseen_wer <= .10 and totals["intelligibility"] >= 4
                   and totals["pronunciation"] >= 4
                   and all(e.get("recommendation") != "reject"
                           and e["ratings"]["intelligibility"] >= 3 and e["ratings"]["pronunciation"] >= 3
                           for e, _, _ in trials))
        results[candidate] = dict(trials=len(trials), listeners=len(listeners), heldOutPassages=len(held_by_passage),
            wordErrorRate=round(wer, 4), heldOutWordErrorRate=None if unseen_wer is None else round(unseen_wer,4),
            weightedPercent=round(sum(totals[k]*v/5 for k,v in WEIGHTS.items()), 2),
            metrics={k: round(v, 2) for k,v in totals.items()},
            disposition="eligible for owner review" if passing else "hold")
    return results


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("exports", nargs="+", type=Path)
    args = cli.parse_args()
    rows = [entry for path in args.exports for entry in json.loads(path.read_text())["entries"]]
    print(json.dumps(evaluate(rows), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
