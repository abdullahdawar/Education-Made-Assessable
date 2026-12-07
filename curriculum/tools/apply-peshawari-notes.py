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
    args.destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=args.destination.parent, delete=False) as tmp:
        json.dump(bundle, tmp, ensure_ascii=False, indent=2)
    Path(tmp.name).replace(args.destination)
    print(f"{len(revisions)} revised Pashto notes staged. {len(indexed)-len(revisions)} topics remain outside this conversion.")


if __name__ == "__main__":
    main()
