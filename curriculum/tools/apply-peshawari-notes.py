"""Apply individually identified Pashto lecture revisions to a separate review bundle."""
import argparse
import hashlib
import json
from pathlib import Path
import tempfile

ROOT = Path(__file__).resolve().parents[2]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("destination", type=Path)
    cli.add_argument("--plain-vocabulary", action="store_true")
    args = cli.parse_args()
    if args.destination.resolve() == args.source.resolve():
        cli.error("Select a separate destination")
    bundle = json.loads(args.source.read_text())
    revisions = json.loads((ROOT / "docs/peshawari-pashto-review-passages.json").read_text())
    indexed = {(u["subject"], u["slug"], l.get("id") or f"lesson-{i}"): l["body"]
               for u in bundle["units"] if u["grade"] == 1
               for i, l in enumerate(u["lessons"], 1)}
    for rev in revisions:
        body = indexed[rev["subject"], rev["unit"], rev["section"]]
        current = body["ps"]
        if current not in (rev["existingPashto"], rev["revisedPashto"]):
            raise ValueError(f"Stale source for {rev['unit']}/{rev['section']}")
        if body["en"] != rev["english"]:
            raise ValueError(f"Changed English source for {rev['unit']}/{rev['section']}")
        if rev["subject"] == "urdu" and current.split("\n\n")[-1] != rev["revisedPashto"].split("\n\n")[-1]:
            raise ValueError("Urdu learning passage changed")
        if hashlib.sha256(rev["revisedPashto"].encode()).hexdigest() != rev["revisedHash"]:
            raise ValueError("Revision hash mismatch")
        body["ps"] = rev["revisedPashto"]
    if args.plain_vocabulary:
        plain = json.loads((ROOT / "docs/peshawari-vocabulary-samples.json").read_text())
        for row in plain:
            body = indexed[row["subject"], row["unit"], row["section"]]
            if hashlib.sha256(body["ps"].encode()).hexdigest() != row["sourceRevision"]:
                raise ValueError(f"Stale vocabulary source {row['id']}")
            if body["ps"].count(row["previous"]) != 1:
                raise ValueError(f"Ambiguous vocabulary source {row['id']}")
            if hashlib.sha256(row["simplified"].encode()).hexdigest() != row["speechHash"]:
                raise ValueError(f"Changed vocabulary draft {row['id']}")
            body["ps"] = body["ps"].replace(row["previous"], row["simplified"], 1)
        instructions = json.loads((ROOT / "curriculum/grade-1-v2/peshawari/plain-language.json").read_text())
        for field, keys in (("assessmentInstructions", ("assessments", "examinations")),
                            ("activityInstructions", ("activities",))):
            phrases = {row["previous"]: row["simplified"] for row in instructions[field]}
            for unit in bundle["units"]:
                if unit["grade"] != 1:
                    continue
                for key in keys:
                    for item in unit.get(key, []):
                        language = item.get("instructions")
                        if isinstance(language, dict) and language.get("ps") in phrases:
                            language["ps"] = phrases[language["ps"]]
    args.destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=args.destination.parent, delete=False) as tmp:
        json.dump(bundle, tmp, ensure_ascii=False, indent=2)
    Path(tmp.name).replace(args.destination)
    print(f"{len(revisions)} revised Pashto notes staged. {len(indexed)-len(revisions)} topics remain outside this conversion.")


if __name__ == "__main__":
    main()
