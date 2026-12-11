"""Check the complete Science course and the prior Grade 2 review baseline."""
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


baseline = load("before-science.json")
units = load("import.json")["units"]
previous = [u for u in units if u["subject"] in {"mathematics", "english"}]
assert previous == baseline["units"] and len(previous) == 25
forms = sum(len(u["assessments"]) + len(u.get("examinations", [])) for u in previous)
assert forms == 79 and sum(len(u["activities"]) for u in previous) == 25
for path, expected in baseline["resourceHashes"].items():
    assert digest((review / path).read_bytes()) == expected, path
assert sum(p.endswith(".pdf") for p in baseline["resourceHashes"]) == 304
queue = load("narration-queue.json")
assert [job for job in queue if job["subject"] in {"mathematics", "english"}] == baseline["queue"]
assert len(baseline["queue"]) == 100

matrix = (root / "docs/grade-2-science-coverage.md").read_text(encoding="utf-8")
codes = re.findall(r"\*\*(2[A-Za-z]+\.\d{2})\*\*", matrix)
assert len(codes) == len(set(codes)) == 44
science = [u for u in units if u["subject"] == "science"]
assert len(science) == 10
assert {o["reference"].split()[-1] for u in science for o in u["objectives"]} == set(codes)
science_queue = {(j["unit"], j["topic"], j["language"]): j["sourceHash"]
                 for j in queue if j["subject"] == "science"}
assert science_queue == {(unit["slug"], lesson["id"], lang): digest(body.encode())
                         for unit in science for lesson in unit["lessons"]
                         for lang, body in lesson["body"].items()}
assert len(science_queue) == 60
rounds = exams = 0
for unit in science:
    assert len(unit["lessons"]) == 3 and len(unit["assessments"]) == 3
    activity, = unit["activities"]
    assert len(activity["rounds"]) == 7
    for r in activity["rounds"]:
        assert r["resourceId"] == "review-illustration"
        assert set(r["answer"]) <= {choice["id"] for choice in r["choices"]}
    rounds += len(activity["rounds"])
    for exam in unit.get("examinations", []):
        assert len(exam["questions"]) == 12
        exams += 1
    for lang in ("en", "ps"):
        for kind, expected in (("notes", 1), ("homework", 7)):
            docs = [r for r in unit["resources"] if r["kind"] == kind and r.get("language") == lang]
            assert len(docs) == expected
            extracts = set()
            for doc in docs:
                pages = [p.extract_text().strip() for p in PdfReader(review / doc["path"]).pages]
                assert all(pages), doc["path"]
                extracts.add("\n".join(pages))
            assert len(extracts) == expected
assert rounds == 70 and exams == 2
print("PASS 44 objectives, 10 Science units, 70 rounds, 160 PDFs, 30 unit forms, 2 exams, 60 hashes")
print("PASS English and Mathematics: 304 identical PDFs, 79 unchanged forms, 25 games, 100 identical narration jobs")
