"""Copy the prepared curriculum bundle for an isolated local classroom demo."""
import argparse
import json
from pathlib import Path
import shutil

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    args.destination.mkdir(parents=True, exist_ok=True)
    shutil.copytree(args.source / "resources", args.destination / "resources", dirs_exist_ok=True)
    bundle = json.loads((args.source / "import.json").read_text())
    for unit in bundle["units"]:
        if (unit["grade"], unit["subject"], unit["slug"]) == (1, "science", "science-01"):
            unit["state"] = "published"
    (args.destination / "import.json").write_text(json.dumps(bundle, ensure_ascii=False))
