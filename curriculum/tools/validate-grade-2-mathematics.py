"""Validate the assembled Grade 2 review without exporting private marking data."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

from pypdf import PdfReader

from assessment_prompt_audit import collisions

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "narration"))
from peshawari import prepare

LANGUAGES = {"en", "ps"}


def require(condition, issue):
    if not condition:
        raise ValueError(issue)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("review", type=Path)
    review = cli.parse_args().review
    bundle = json.loads((review / "import.json").read_text())["units"]
    units = sorted((u for u in bundle if u["grade"] == 2 and u["subject"] == "mathematics"),
                   key=lambda u: u["position"])
    require([u["position"] for u in units] == list(range(1, 14)), "Expected thirteen distinct Mathematics unit positions")
    require(all(u["state"] == "published" for u in units), "A review unit is unpublished")
    matrix = (ROOT / "docs/grade-2-mathematics-coverage.md").read_text()
    expected = re.findall(r"\*\*(2[A-Za-z]+\.\d\d)\*\*", matrix)
    actual = [o["reference"].split()[-1] for u in units for o in u["objectives"]]
    require(len(expected) == len(set(expected)) == 48 and Counter(expected) == Counter(actual),
            "Objective codes do not match the complete Stage 2 matrix")
    require(len(units[0].get("examinations", [])) == 2
            and all(len(x["questions"]) == 13 for x in units[0]["examinations"])
            and all(not u.get("examinations") for u in units[1:]), "Expected two first-unit course examinations")
    require(not collisions(units), "Exam prompt overlap found")
    pages = 0
    sources = {}
    for unit in units:
        slug = unit["slug"]
        require(len(unit["activities"]) == 1 and len(unit["assessments"]) == 3, f"{slug}: game or unit-test count differs")
        counts = Counter((r["kind"], r.get("language")) for r in unit["resources"])
        require(counts["illustration", None] == 1, f"{slug}: expected one illustration")
        for locale in LANGUAGES:
            require(counts["notes", locale] == 1 and counts["homework", locale] == 7, f"{slug}: invalid PDF inventory for {locale}")
        for item in unit["resources"]:
            path = review / item["path"]
            require(path.is_file(), f"{slug}: missing {item['id']}")
            if path.suffix == ".pdf":
                document = PdfReader(path)
                require(all((page.extract_text() or "").strip() for page in document.pages),
                        f"{slug}: page without extractable text in {item['id']}")
                pages += len(document.pages)
        for topic in unit["lessons"]:
            require(set(topic["body"]) == LANGUAGES, f"{slug}: incomplete bilingual topic")
            prepare(topic["body"]["ps"])
            for locale, text in topic["body"].items():
                identity = (slug, topic["id"], locale)
                require(identity not in sources, f"{slug}: duplicate topic identity")
                sources[identity] = sha256(text.encode()).hexdigest()
    queue = [job for job in json.loads((review / "narration-queue.json").read_text())
             if job["grade"] == 2 and job["subject"] == "mathematics"]
    hashes = {(r["unit"], r["topic"], r["language"]): r["sourceHash"] for r in queue}
    require(len(hashes) == len(queue) and hashes == sources, "Narration queue is duplicated or stale")
    print(f"{len(units)} units · {len(actual)} objectives · 39 unit tests · 2 cumulative exams "
          f"· 208 PDFs/{pages} pages · {len(hashes)} current narration hashes")


if __name__ == "__main__":
    main()
