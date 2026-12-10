"""Check the first Science unit and the prior Grade 2 review baseline."""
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
previous = [u for u in units if u["subject"] != "science"]
assert previous == baseline["units"] and len(previous) == 25
forms = sum(len(u["assessments"]) + len(u.get("examinations", [])) for u in previous)
assert forms == 79 and sum(len(u["activities"]) for u in previous) == 25
for path, expected in baseline["resourceHashes"].items():
    assert digest((review / path).read_bytes()) == expected, path
assert sum(p.endswith(".pdf") for p in baseline["resourceHashes"]) == 304
queue = load("narration-queue.json")
assert [job for job in queue if job["subject"] != "science"] == baseline["queue"]
assert len(baseline["queue"]) == 100

matrix = (root / "docs/grade-2-science-coverage.md").read_text(encoding="utf-8")
codes = re.findall(r"\*\*(2[A-Za-z]+\.\d{2})\*\*", matrix)
assert len(codes) == len(set(codes)) == 44
unit, = [u for u in units if u["subject"] == "science"]
assert len(unit["lessons"]) == 3 and len(unit["assessments"]) == 3
assert len(unit["objectives"]) == 8
assert all(o["reference"].split()[-1] in codes for o in unit["objectives"])
activity, = unit["activities"]
assert len(activity["rounds"]) == 7
assert all(r["resourceId"] == "review-illustration" for r in activity["rounds"])
science_queue = {(j["topic"], j["language"]): j["sourceHash"] for j in queue if j["subject"] == "science"}
assert science_queue == {(lesson["id"], lang): digest(body.encode())
                         for lesson in unit["lessons"] for lang, body in lesson["body"].items()}
assert len(science_queue) == 6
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
print("PASS 44 mapped objectives; Unit 1: 8 objectives, 7 rounds, 16 PDFs, 3 forms, 6 hashes")
print("PASS English and Mathematics: 304 identical PDFs, 79 unchanged forms, 25 games, 100 identical narration jobs")
