"""Validate the private English review bundle without disclosing assessment content."""
import hashlib
import json
from pathlib import Path
import re
import sys

from pypdf import PdfReader

review = Path(sys.argv[1])
root = Path(__file__).resolve().parents[2]


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def digest(data):
    return hashlib.sha256(data).hexdigest()


bundle = read(review / "import.json")["units"]
english = [unit for unit in bundle if unit["subject"] == "english"]
math = [unit for unit in bundle if unit["subject"] == "mathematics"]
baseline = read(review / "mathematics-before-english.json")
assert math == baseline["units"]
assert len(baseline["pdf"]) == 208
for path, expected in baseline["pdf"].items():
    assert digest((review / path).read_bytes()) == expected, path

matrix = (root / "docs/grade-2-english-coverage.md").read_text()
mapped = re.findall(r"\*\*(2\w+\.\d{2})\*\*", matrix)
actual = [obj["reference"].split()[-1] for unit in english for obj in unit["objectives"]]
assert actual == mapped
assert len(set(actual)) == 99
assert len(english) == 12

queue = read(review / "narration-queue.json")
entries = {(job["unit"], job["topic"]): job for job in queue if job["subject"] == "english"}
assert len(entries) == 24
assert sum(job["subject"] == "mathematics" for job in queue) == 76
pages = 0
for unit in english:
    assert len(unit["lessons"]) == 2
    for lesson in unit["lessons"]:
        job = entries[unit["slug"], lesson["id"]]
        assert list(lesson["body"]) == ["en"]
        assert job["language"] == "en" and job["status"] == "awaiting-generation"
        assert job["sourceHash"] == digest(lesson["body"]["en"].encode())
    assert len(unit["activities"]) == 1
    assert len({r["prompt"]["en"] for r in unit["activities"][0]["rounds"]}) == 7
    assert len(unit["assessments"]) == 3
    resources = unit["resources"]
    assert sum(r["kind"] == "illustration" for r in resources) == 1
    for kind, expected in (("notes", 1), ("homework", 7)):
        files = [r for r in resources if r["kind"] == kind]
        assert len(files) == expected and all(r["language"] == "en" for r in files)
        texts = set()
        for resource in files:
            pdf = PdfReader(review / resource["path"])
            text = [p.extract_text().strip() for p in pdf.pages]
            assert all(text), resource["path"]
            texts.add("\n".join(text))
            pages += len(text)
        assert len(texts) == expected
exams = [exam for unit in english for exam in unit.get("examinations", ())]
assert len(exams) == 2 and all(len(exam["questions"]) == 12 for exam in exams)
print(f"PASS 99 codes, 24 hashes, 84 rounds, 96 PDFs / {pages} pages, 36 unit assessments, 2 exams")
print("PASS unchanged Mathematics import definitions and 208 byte-identical PDFs")
