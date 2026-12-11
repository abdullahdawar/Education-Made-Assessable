"""Verify the Islamiyat review pack and its pre-import preservation baseline."""
from hashlib import sha256
import json
from pathlib import Path
import sys

from pypdf import PdfReader

review = Path(sys.argv[1])
protected = {"mathematics", "english", "science", "urdu"}


def load(name):
    return json.loads((review / name).read_text(encoding="utf-8"))


def digest(data):
    return sha256(data).hexdigest()


baseline = load("before-islamiyat.json")
units = load("import.json")["units"]
previous = [u for u in units if u["subject"] in protected]
assert previous == baseline["units"] and len(previous) == 45
assert sum(len(u["lessons"]) for u in previous) == 112
assert sum(len(u["activities"]) for u in previous) == 45
assert sum(len(u["assessments"]) + len(u.get("examinations", ())) for u in previous) == 143
assert sum(path.endswith(".pdf") for path in baseline["resourceHashes"]) == 544
for path, expected in baseline["resourceHashes"].items():
    assert digest((review / path).read_bytes()) == expected, path
queue = load("narration-queue.json")
assert [job for job in queue if job["subject"] in protected] == baseline["queue"]
assert len(baseline["queue"]) == 180
course = [u for u in units if u["subject"] == "islamiyat"]
assert len(course) == 7
assert [len(u["objectives"]) for u in course] == [5, 3, 7, 8, 4, 10, 2]
assert len({o["reference"] for u in course for o in u["objectives"]}) == 39
jobs = [job for job in queue if job["subject"] == "islamiyat"]
assert len(jobs) == 30
assert {(job["unit"],job["topic"],job["language"]): job["sourceHash"] for job in jobs} == {
    (unit["slug"], lesson["id"], lang): digest(value.encode())
    for unit in course for lesson in unit["lessons"] for lang, value in lesson["body"].items()
}
assert sum(j["language"] == "ar" and j["status"] == "qualified-recitation-hold" for j in jobs) == 2
assert sum(j["language"] in ("en","ps") and j["status"] == "religious-wording-review" for j in jobs) == 28

for unit in course:
    assert len(unit["lessons"]) == 2
    assert len(unit["assessments"]) == 3
    activity, = unit["activities"]
    assert len(activity["rounds"]) == 7
    assert sum(r["kind"]=="illustration" for r in unit["resources"]) == 1
    for lang in ("en", "ps"):
        for kind, expected in (("notes",1),("homework",7)):
            resources = [r for r in unit["resources"] if r["kind"]==kind and r.get("language")==lang]
            assert len(resources) == expected
            extracts = set()
            for resource in resources:
                pages = [page.extract_text().strip() for page in PdfReader(review / resource["path"]).pages]
                assert pages and all(pages), resource["path"]
                extracts.add("\n".join(pages))
            assert len(extracts) == expected
exams = [exam for unit in course for exam in unit.get("examinations", ())]
assert len(exams) == 2 and all(len(exam["questions"]) == 7 for exam in exams)
print("PASS 39 outcomes, 7 units, 49 rounds, 112 PDFs, 21 unit forms, 2 exams and 30 source hashes")
print("PASS 45 earlier units, 45 games, 544 byte-identical PDFs, 143 forms and 180 unchanged narration jobs")
