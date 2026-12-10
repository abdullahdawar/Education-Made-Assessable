"""Validate the Urdu course and preserve the previous subjects' local baseline."""
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

from pypdf import PdfReader

review = Path(sys.argv[1])
root = Path(__file__).resolve().parents[2]


def load(name):
    return json.loads((review / name).read_text(encoding="utf-8"))


def digest(data):
    return sha256(data).hexdigest()


baseline = load("before-urdu.json")
units = load("import.json")["units"]
existing = [unit for unit in units if unit["subject"] in {"mathematics", "english", "science"}]
assert existing == baseline["units"] and len(existing) == 35
assert sum(len(unit["activities"]) for unit in existing) == 35
assert sum(len(unit["assessments"]) + len(unit.get("examinations", ())) for unit in existing) == 111
assert sum(p.endswith(".pdf") for p in baseline["resourceHashes"]) == 464
for path, expected in baseline["resourceHashes"].items():
    assert digest((review / path).read_bytes()) == expected, path
queue = load("narration-queue.json")
assert [job for job in queue if job["subject"] in {"mathematics", "english", "science"}] == baseline["queue"]
assert len(baseline["queue"]) == 160

urdu = [unit for unit in units if unit["subject"] == "urdu"]
assert len(urdu) == 10
matrix = (root / "docs/grade-2-urdu-coverage.md").read_text(encoding="utf-8")
references = {f"SNC Urdu 2020 p. {page}, {item}": int(unit) for item, page, unit in
              re.findall(r"^\| (.+? \d+) \| (\d+) \| .+ \| (\d+) \|$", matrix, re.M)}
assert len(references) == 85
assert references == {obj["reference"]: unit["position"] for unit in urdu for obj in unit["objectives"]}
jobs = [job for job in queue if job["subject"] == "urdu"]
assert len(jobs) == 20
assert all(job["language"] == "ur" and job["status"] == "experimental-voice-hold" for job in jobs)
assert {(job["unit"], job["topic"]): job["sourceHash"] for job in jobs} == {
    (unit["slug"], lesson["id"]): digest(lesson["body"]["ur"].encode())
    for unit in urdu for lesson in unit["lessons"]
}


def check_text(value):
    assert set(value) == {"ur"} and value["ur"].strip()


page_count = 0
for unit in urdu:
    for key in ("label", "description"):
        check_text(unit[key])
    assert len(unit["lessons"]) == 2
    for lesson in unit["lessons"]:
        check_text(lesson["label"])
        check_text(lesson["body"])
    for obj in unit["objectives"]:
        check_text(obj["label"])
    activity, = unit["activities"]
    check_text(activity["title"])
    assert len(activity["rounds"]) == len({r["prompt"]["ur"] for r in activity["rounds"]}) == 7
    for round_ in activity["rounds"]:
        for key in ("prompt", "hint", "explanation"):
            check_text(round_[key])
        for choice in round_["choices"]:
            check_text(choice["label"])
    assert len(unit["assessments"]) == 3
    for form in unit["assessments"] + unit.get("examinations", []):
        check_text(form["title"])
        check_text(form["instructions"])
        for q in form["questions"]:
            check_text(q["prompt"])
            assert q["type"] == "long_answer" and q["answer"]["rubric"]
    for kind, count in (("notes", 1), ("homework", 7)):
        resources = [r for r in unit["resources"] if r["kind"] == kind]
        assert len(resources) == count
        extracts = set()
        for resource in resources:
            assert resource["language"] == "ur"
            pages = [page.extract_text().strip() for page in PdfReader(review / resource["path"]).pages]
            assert pages and all(re.search(r"[\u0600-\u06ff\ufb50-\ufeff]", page) for page in pages), resource["path"]
            page_count += len(pages)
            extracts.add("\n".join(pages))
        assert len(extracts) == count
exams = [form for unit in urdu for form in unit.get("examinations", [])]
assert len(exams) == 2 and all(len(exam["questions"]) == 12 for exam in exams)
print(f"PASS 85 objective locators, 10 units, 70 rounds, 80 PDFs / {page_count} Urdu pages, 30 forms, 2 exams, 20 hashes")
print("PASS 35 existing units, 35 games, 464 byte-identical PDFs, 111 unchanged forms, 160 unchanged narration candidates")
