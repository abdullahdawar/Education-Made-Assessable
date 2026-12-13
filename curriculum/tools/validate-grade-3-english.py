"""Verify the Grade 3 English framework coverage and isolated review bundle."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]
GROUPS = {"Rw": 4, "Rv": 7, "Rg": 11, "Rs": 4, "Ri": 17, "Ra": 5,
          "Ww": 6, "Wv": 7, "Wg": 8, "Ws": 4, "Wc": 6, "Wp": 5,
          "SLm": 5, "SLs": 2, "SLg": 4, "SLp": 5, "SLr": 2}
CODE = re.compile(r"\b3[A-Za-z]{2,3}\.\d{2}\b")


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("review", type=Path)
    args = parser.parse_args()
    authored = load(ROOT / "curriculum/grade-3-v2/english.json")["units"]
    units = [unit for unit in load(args.review / "import.json")["units"]
             if unit["grade"] == 3 and unit["subject"] == "english"]
    queue = [job for job in load(args.review / "narration-queue.json")
             if job["grade"] == 3 and job["subject"] == "english"]
    expected = {f"3{group}.{number:02}" for group, total in GROUPS.items()
                for number in range(1, total + 1)}
    refs = [CODE.search(item["reference"]) for unit in authored for item in unit["objectives"]]
    require(all(refs) and len(refs) == len(expected) and {match[0] for match in refs} == expected,
            "Missing, duplicate or unknown English objective")
    require(len(units) == len(authored) == 12, "Invalid English unit count")
    require([u["slug"] for u in units] == [u["slug"] for u in authored], "Stale unit inventory")
    require([u["position"] for u in units] == list(range(1, 13)), "Invalid English course order")
    hashes = {}
    rounds = pdfs = exams = 0
    for public, imported in zip(authored, units):
        slug = public["slug"]
        require(len(public["homework"]) == 7 and len(imported["assessments"]) == 3,
                f"{slug}: missing worksheets or assessments")
        require(public["lessons"] == imported["lessons"], f"{slug}: stale lessons")
        require(len(public["activities"]) == 1 and len(public["activities"][0]["rounds"]) >= 7,
                f"{slug}: incomplete activity")
        rounds += len(public["activities"][0]["rounds"])
        for topic in public["lessons"]:
            require(set(topic["body"]) == {"en"}, f"{slug}: non-English narration")
            hashes[slug, topic["id"], "en"] = sha256(topic["body"]["en"].encode()).hexdigest()
        resources = [r for r in imported["resources"] if r["kind"] in {"notes", "homework"}]
        require(len(resources) == 8 and all(r["language"] == "en" for r in resources),
                f"{slug}: incorrect PDF inventory")
        for resource in resources:
            pages = PdfReader(args.review / resource["path"]).pages
            require(len(pages) > 0 and all(page.extract_text().strip() for page in pages),
                    f"{slug}: PDF with missing text")
        pdfs += len(resources)
        forms = imported.get("examinations", [])
        for form in forms:
            require(len(form["questions"]) == 12 and sum(q["marks"] for q in form["questions"]) == 48,
                    "Invalid cumulative English examination")
        exams += len(forms)
    require(exams == 2, "Two cumulative English exams are required")
    actual = {(j["unit"], j["topic"], j["language"]): j["sourceHash"] for j in queue}
    require(len(queue) == len(actual) and actual == hashes, "Stale, missing or duplicate narration entries")
    print(f"{len(units)} units · {len(refs)} objectives · {rounds} rounds · {pdfs} PDFs · "
          f"{3 * len(units)} unit forms · {exams} exams · {len(queue)} source hashes")


if __name__ == "__main__":
    main()
