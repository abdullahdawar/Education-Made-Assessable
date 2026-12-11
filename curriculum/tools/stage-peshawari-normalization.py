"""Stage the individually written normalization revisions in a separate bundle."""
import argparse
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "narration"))
from generate import sections
from peshawari import prepare


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("original", type=Path)
    parser.add_argument("staged", type=Path)
    args = parser.parse_args()
    if args.original.resolve() == args.staged.resolve():
        parser.error("Choose a separate staging output")
    revisions = json.loads((ROOT / "curriculum/grade-1-v2/peshawari/normalization-review.json").read_text())
    for editorial in sorted((ROOT / "curriculum/grade-1-v2/peshawari").glob("*-plain-language.json")):
        revisions.extend(json.loads(editorial.read_text()))
    bundle = json.loads(args.original.read_text())
    bodies = {(unit["subject"], unit["slug"], section): body
              for unit in bundle["units"] if unit["grade"] == 1 for section, body in sections(unit)}
    for revision in revisions:
        key = tuple(revision[field] for field in ("subject", "unit", "section"))
        body = bodies[key]
        if body["ps"] == revision.get("pashto"):
            continue
        if hashlib.sha256(body["ps"].encode()).hexdigest() != revision["sourceHash"]:
            raise ValueError(f"Stale revision for {'/'.join(key)}")
        if "pashto" in revision:
            prepare(revision["pashto"])
            body["ps"] = revision["pashto"]
    args.staged.parent.mkdir(parents=True, exist_ok=True)
    args.staged.write_text(json.dumps(bundle, ensure_ascii=False, indent=2) + "\n")
    print(f"Staged {sum('pashto' in r for r in revisions)} revisions. Five qualified-review holds remain.")


if __name__ == "__main__":
    main()
