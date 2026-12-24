"""Private Grade 1 reader projection. No access to assessment or media inputs."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
LOCAL = ROOT / "output/local/int"
PIN = "1491217e481a1239138780c8d6b1340ea762a627"


def require(ok, key):
    if not ok:
        raise ValueError(key)


def main(dest, assets):
    require(dest.parent == LOCAL and dest.name.startswith("h1-") and not any(dest.iterdir()), "fresh directory")
    inventory = json.loads(subprocess.check_output(
        ["git", "show", PIN + ":docs/grade-1-h1-stream-b-safe-inventory.json"], cwd=ROOT))
    require(inventory["resourceScope"] == "private-integration-review" and
            inventory["releaseStatus"] == "unapproved", "scope")
    report = []
    for name, digest in json.loads(Path(__file__).with_name("h1-inputs.json").read_text()).items():
        raw = (LOCAL / "projection-23" / (name + ".json")).read_bytes()
        require(hashlib.sha256(raw).hexdigest() == digest, name)
        book = json.loads(raw)
        require(book["mode"] == "reader" and book["course"] == name, name)
        rows = sorted((u for u in inventory["units"] if u["courseId"] == "grade-1/" + name[3:]),
                      key=lambda u: u["position"])
        for i, (unit, row) in enumerate(zip(book["units"], rows, strict=True), 1):
            old = unit["id"]
            canonical = old
            if name == "g1-english":
                require(old == f"english-{i}", old)
                canonical = f"english-{i:02}"
            elif name == "g1-mathematics" and i > 1:
                require(old == ("names" if i == 2 else f"maths-{i}"), old)
                canonical = "number-names" if i == 2 else f"maths-{i:02}"
            require(row["unitId"] == canonical and row["position"] == i and
                    row["officialAssessmentStatus"] == "held" and row["offlineOfficialCredit"] is False, old)
            require(not unit["programs"] and set(unit) == {"id","label","pages","programs"}, old)
            unit["id"] = canonical
            for page in unit["pages"]:
                require(set(page) == {"id","label","body","hashes"}, old)
            for r in row["resources"]:
                path = (assets / r["path"]).resolve()
                require(path.is_relative_to(assets / "resources") and
                        r["distribution"] == "private-integration-review", old)
                data = path.read_bytes()
                require(len(data) == r["bytes"] and hashlib.sha256(data).hexdigest() == r["sha256"], path.name)
            kinds = [r["kind"] for r in row["resources"]]
            require(kinds.count("notes")==2 and kinds.count("homework")==14 and kinds.count("illustration")==1, old)
            report.append(dict(course=name, unit=canonical, previous=old, pages=len(unit["pages"]),
                               verifiedPDFs=16, verifiedIllustrations=1, official="held",
                               activityIds=[a["id"] for a in row["practiceActivities"]]))
        (dest / (name+".json")).write_text(json.dumps(book,ensure_ascii=False,separators=(",",":")))
    require(len(report)==63,"unit total")
    (dest / "audit.json").write_text(json.dumps(report,indent=2)+"\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve())
