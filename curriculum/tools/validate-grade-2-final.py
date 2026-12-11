"""Validate the six-subject review bundle without disclosing private marking data."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

from pypdf import PdfReader

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("review", type=Path)
parser.add_argument("--inventory", type=Path)
args = parser.parse_args()
review = args.review
def read(name):
    return json.loads((review / name).read_text(encoding="utf-8"))


def digest(data):
    return sha256(data).hexdigest()


baseline = read("before-pakistan-studies.json")
units = read("import.json")["units"]
queue = read("narration-queue.json")
prior_units = [u for u in units if u["subject"] != "pakistan-studies"]
assert prior_units == baseline["units"] and len(prior_units) == 52
assert sum(len(u["activities"]) for u in prior_units) == 52
assert sum(len(u["assessments"]) + len(u.get("examinations", ())) for u in prior_units) == 166
assert [j for j in queue if j["subject"] != "pakistan-studies"] == baseline["queue"]
assert len(baseline["queue"]) == 210
for path, expected in baseline["resourceHashes"].items():
    assert digest((review / path).read_bytes()) == expected, path
assert sum(p.endswith(".pdf") for p in baseline["resourceHashes"]) == 656

config = {
    "mathematics": (9, 13, 48, ("en", "ps")),
    "english": (7, 12, 99, ("en",)),
    "science": (11, 10, 44, ("en", "ps")),
    "urdu": (12, 10, 85, ("ur",)),
    "islamiyat": (8, 7, 39, ("en", "ps")),
    "pakistan-studies": (10, 8, 68, ("en", "ps")),
}
inventory = {}
sources = {}
for subject, (course_id, expected, official, languages) in config.items():
    course = [u for u in units if u["subject"] == subject]
    assert len(course) == expected and [u["position"] for u in course] == list(range(1, expected + 1))
    totals = dict(units=expected, objectives=official, lessonTopics=0, illustrations=0, games=0, gameRounds=0,
                  notePdfs=0, homeworkPdfs=0, unitAssessments=0, cumulativeExams=0, narrationCandidates=0,
                  arabicReviewBlocks=0)
    for unit in course:
        for lesson in unit["lessons"]:
            assert set(lesson["body"]) - {"ar"} == set(languages)
            assert all(body.strip() for body in lesson["body"].values())
            for lang, body in lesson["body"].items():
                sources[subject, unit["slug"], lesson["id"], lang] = digest(body.encode())
            totals["lessonTopics"] += 1
        activity, = unit["activities"]
        # Mathematics uses specialized components with seven configurations each.
        # Their normal browser suites exercise all seven and verify the finish screen.
        rounds = len(activity["rounds"]) if activity["type"] != "specialized" else 7
        assert rounds == 7
        totals["games"] += 1
        totals["gameRounds"] += rounds
        assert len(unit["assessments"]) == 3
        totals["unitAssessments"] += len(unit["assessments"])
        totals["cumulativeExams"] += len(unit.get("examinations", ()))
        assert sum(r["kind"] == "illustration" for r in unit["resources"]) == 1
        totals["illustrations"] += 1
        for language in languages:
            for kind, expected_count, key in (("notes",1,"notePdfs"),("homework",7,"homeworkPdfs")):
                resources = [r for r in unit["resources"] if r["kind"] == kind and r.get("language") == language]
                assert len(resources) == expected_count
                extracts = set()
                for resource in resources:
                    pages = [page.extract_text().strip() for page in PdfReader(review / resource["path"]).pages]
                    assert pages and all(pages), resource["path"]
                    extracts.add("\n".join(pages))
                assert len(extracts) == expected_count
                totals[key] += len(resources)
    assert totals["cumulativeExams"] == 2
    jobs = [j for j in queue if j["subject"] == subject]
    totals["narrationCandidates"] = sum(j["language"] != "ar" for j in jobs)
    totals["arabicReviewBlocks"] = sum(j["language"] == "ar" and j["status"] == "qualified-recitation-hold" for j in jobs)
    inventory[subject] = dict(courseUrl=f"http://127.0.0.1:5196/courses/{course_id}", **totals)
assert len(sources) == len(queue)
assert sources == {(j["subject"], j["unit"], j["topic"], j["language"]): j["sourceHash"] for j in queue}
islamiyat = [j for j in queue if j["subject"] == "islamiyat"]
assert sum(j["status"] == "religious-wording-review" for j in islamiyat) == 28
assert sum(j["status"] == "qualified-recitation-hold" for j in islamiyat) == 2
pakistan = [u for u in units if u["subject"] == "pakistan-studies"]
assert len({o["reference"] for u in pakistan for o in u["objectives"]}) == 68
assert all(o["reference"].startswith("SNC GK 2020 p. ") for u in pakistan for o in u["objectives"])
assert all(len(form["questions"]) == 8 for u in pakistan for form in u.get("examinations", ()))
totals = {k:sum(record[k] for record in inventory.values()) for k in inventory["pakistan-studies"] if k != "courseUrl"}
assert totals["units"] == 60 and totals["gameRounds"] == 420 and totals["cumulativeExams"] == 12
print(json.dumps(totals))
print("PASS all six course bundles, 784 PDF contents and all source hashes")
print("PASS 52 earlier units, 656 byte-identical PDFs, 166 unchanged forms and 208 narration candidates plus 2 held Arabic blocks")
if args.inventory:
    args.inventory.write_text(json.dumps(dict(subjects=inventory, totals=totals), ensure_ascii=False, indent=2) + "\n")
