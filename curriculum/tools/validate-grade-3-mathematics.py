"""Verify Stage 3 Mathematics or Science and the generated private review bundle."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]
STRANDS = {
    "mathematics": {"Nc": 6, "Ni": 10, "Nm": 2, "Np": 5, "Nf": 8,
                    "Gt": 4, "Gg": 11, "Gp": 2, "Ss": 3, "Sp": 2},
    "science": {"TWSm": 3, "TWSp": 4, "TWSc": 6, "TWSa": 4, "Bs": 3, "Bp": 4,
                "Be": 1, "Cm": 2, "Cp": 4, "Cc": 1, "Pf": 4, "Ps": 3,
                "Pe": 3, "ESp": 2, "ESs": 3, "SIC": 4},
}


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("review", type=Path)
    parser.add_argument("--complete", action="store_true")
    parser.add_argument("--subject", choices=(*STRANDS, "islamiyat", "pakistan-studies"), default="mathematics")
    args = parser.parse_args()
    subject = args.subject
    authored = load(ROOT / "curriculum/grade-3-v2" / f"{subject}.json")["units"]
    units = [unit for unit in load(args.review / "import.json")["units"]
             if unit["grade"] == 3 and unit["subject"] == subject]
    queue = [job for job in load(args.review / "narration-queue.json")
             if job["grade"] == 3 and job["subject"] == subject]
    if subject in STRANDS:
        expected = {f"3{strand}.{number:02}" for strand, total in STRANDS[subject].items()
                    for number in range(1, total + 1)}
        coverage = Counter(objective["reference"].split()[-1]
                           for unit in authored for objective in unit["objectives"])
    elif subject == "islamiyat":
        pattern = r"p\.\s*(\d+)|\*\*([^*]+?) (\d+)(?:–(\d+))?:\*\*"
        matrix = (ROOT / "docs/grade-3-islamiyat-coverage.md").read_text()
        expected = set()
        for line in matrix.splitlines():
            if not re.match(r"^\| \d+\.", line):
                continue
            page = None
            for match in re.finditer(pattern, line.split("|")[2]):
                if match[1]:
                    page = match[1]
                else:
                    for index in range(int(match[3]), int(match[4] or match[3]) + 1):
                        expected.add(f"{int(page)} {match[2]} {index}".casefold())
        require(len(expected) == 80, "Unexpected Islamiyat framework inventory")
    else:
        ranges = [
            (41, "Sun", 3, 5), (42, "Resources", 1, 8), (40, "Habitat", 8, 8),
            (43, "Conservation", 1, 7), (44, "Quaid-e-Azam", 1, 2), (44, "Allama Iqbal", 1, 2),
            (44, "Changing World", 1, 3), (45, "Inventions", 1, 3), (45, "Force and Machines", 4, 4),
            (46, "Government and Citizens", 1, 8), (47, "Disagreement", 1, 5), (47, "Safety", 1, 7),
        ]
        expected = {f"{page} {theme} {i}".casefold()
                    for page, theme, first, last in ranges for i in range(first, last + 1)}
        require(len(expected) == 50, "Unexpected Pakistan Studies framework inventory")
    if subject not in STRANDS:
        coverage = Counter()
        for unit in authored:
            for objective in unit["objectives"]:
                match = re.search(r"p\.\s*(\d+)[, ]*([^,]+?\s+\d+)\s*$", objective["reference"])
                require(match is not None, f"Invalid page-qualified {subject} objective")
                coverage[f"{int(match[1])} {match[2]}".casefold()] += 1
    require(coverage.keys() <= expected and all(count == 1 for count in coverage.values()),
            "Duplicate or unknown curriculum objectives")
    require([u["slug"] for u in units] == [u["slug"] for u in authored], "Stale import inventory")
    require([u["position"] for u in units] == list(range(1, len(units) + 1)), "Invalid unit sequence")
    expected_hashes = {}
    pdf_count = round_count = exam_count = 0
    unit_total = {"islamiyat": 11, "pakistan-studies": 8}.get(subject, 12)
    for public, imported in zip(authored, units):
        slug = public["slug"]
        require(len(public["homework"]) == 7 and len(imported["assessments"]) == 3,
                f"{slug}: incomplete worksheets or assessments")
        require(len(public["activities"]) == 1 and len(public["activities"][0]["rounds"]) >= 7,
                f"{slug}: missing game rounds")
        require(public["lessons"] == imported["lessons"], f"{slug}: stale lessons in import")
        for topic in public["lessons"]:
            require(set(topic["body"]) == {"en", "ps"}, f"{slug}: incomplete narration languages")
            for language, body in topic["body"].items():
                expected_hashes[slug, topic["id"], language] = sha256(body.encode()).hexdigest()
        resources = [r for r in imported["resources"] if r["kind"] in {"notes", "homework"}]
        require(Counter((r["kind"], r["language"]) for r in resources) ==
                {(kind, lang): count for kind, count in [("notes", 1), ("homework", 7)]
                 for lang in ("en", "ps")}, f"{slug}: incomplete bilingual resources")
        for resource in resources:
            path = args.review / resource["path"]
            pages = PdfReader(path).pages
            require(len(pages) > 0 and all(page.extract_text().strip() for page in pages),
                    f"{path.name}: missing extractable text")
        pdf_count += len(resources)
        round_count += len(public["activities"][0]["rounds"])
        exams = imported.get("examinations", [])
        exam_count += len(exams)
        for exam in exams:
            require(len(exam["questions"]) == unit_total and sum(q["marks"] for q in exam["questions"]) == 4 * unit_total,
                    "Incorrect cumulative form inventory or marks")
    actual_hashes = {(r["unit"], r["topic"], r["language"]): r["sourceHash"] for r in queue}
    require(len(queue) == len(actual_hashes) and actual_hashes == expected_hashes,
            "Stale, missing or duplicate narration jobs")
    if subject == "islamiyat":
        require(all(j["status"] == "religious-wording-review" for j in queue), "Islamiyat narration hold changed")
    if args.complete:
        require(len(units) == unit_total and coverage.keys() == expected and exam_count == 2,
                f"Incomplete {subject} course")
        if subject == "mathematics":
            matrix = (ROOT / "docs/grade-3-mathematics-coverage.md").read_text()
            require(set(re.findall(r"TWM\.\d\d", matrix)) == {f"TWM.{i:02}" for i in range(1, 9)},
                    "Missing Thinking and Working Mathematically reference")
    print(f"{len(units)} units · {len(coverage)} objectives · {round_count} rounds · "
          f"{pdf_count} PDFs · {3 * len(units)} unit forms · {exam_count} exams · {len(queue)} source hashes")


if __name__ == "__main__":
    main()
