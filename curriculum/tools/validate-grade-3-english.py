"""Verify Grade 3 English or Urdu framework coverage and the isolated review bundle."""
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
    parser.add_argument("--subject", choices=("english", "urdu"), default="english")
    args = parser.parse_args()
    subject = args.subject
    language = "en" if subject == "english" else "ur"
    unit_total, exam_items = (12, 12) if subject == "english" else (10, 10)
    authored = load(ROOT / "curriculum/grade-3-v2" / f"{subject}.json")["units"]
    units = [unit for unit in load(args.review / "import.json")["units"]
             if unit["grade"] == 3 and unit["subject"] == subject]
    queue = [job for job in load(args.review / "narration-queue.json")
             if job["grade"] == 3 and job["subject"] == subject]
    if subject == "english":
        expected = {f"3{group}.{number:02}" for group, total in GROUPS.items()
                    for number in range(1, total + 1)}
        refs = [CODE.search(item["reference"])[0]
                for unit in authored for item in unit["objectives"]]
    else:
        matrix = (ROOT / "docs/grade-3-urdu-coverage.md").read_text()
        expected = {(int(page), label.split(",")[0].strip())
                    for label, page in re.findall(r"^\| ([^|]+) \| (2[4-8]) \|", matrix, re.M)}
        require(len(expected) == 69, "Unexpected Urdu framework inventory")
        refs = []
        for unit in authored:
            for item in unit["objectives"]:
                reference = re.search(r"p\.\s*(2[4-8]),?\s+([^,]+?\s+\d+)\s*$", item["reference"])
                require(reference is not None, "Invalid page-qualified Urdu objective")
                refs.append((int(reference[1]), reference[2]))
    require(len(refs) == len(expected) and set(refs) == expected,
            f"Missing, duplicate or unknown {subject} objective")
    require(len(units) == len(authored) == unit_total, f"Invalid {subject} unit count")
    require([u["slug"] for u in units] == [u["slug"] for u in authored], "Stale unit inventory")
    require([u["position"] for u in units] == list(range(1, unit_total + 1)), f"Invalid {subject} course order")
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
            require(set(topic["body"]) == {language}, f"{slug}: invalid narration language")
            hashes[slug, topic["id"], language] = sha256(topic["body"][language].encode()).hexdigest()
        resources = [r for r in imported["resources"] if r["kind"] in {"notes", "homework"}]
        require(len(resources) == 8 and all(r["language"] == language for r in resources),
                f"{slug}: incorrect PDF inventory")
        for resource in resources:
            pages = PdfReader(args.review / resource["path"]).pages
            require(len(pages) > 0 and all(page.extract_text().strip() for page in pages),
                    f"{slug}: PDF with missing text")
        pdfs += len(resources)
        forms = imported.get("examinations", [])
        for form in forms:
            require(len(form["questions"]) == exam_items and sum(q["marks"] for q in form["questions"]) == exam_items * 4,
                    f"Invalid cumulative {subject} examination")
        exams += len(forms)
    require(exams == 2, f"Two cumulative {subject} exams are required")
    actual = {(j["unit"], j["topic"], j["language"]): j["sourceHash"] for j in queue}
    require(len(queue) == len(actual) and actual == hashes, "Stale, missing or duplicate narration entries")
    if subject == "urdu":
        require(all(j["status"] == "experimental-voice-hold" for j in queue), "Urdu narration hold changed")
    print(f"{len(units)} units · {len(refs)} objectives · {rounds} rounds · {pdfs} PDFs · "
          f"{3 * len(units)} unit forms · {exams} exams · {len(queue)} source hashes")


if __name__ == "__main__":
    main()
