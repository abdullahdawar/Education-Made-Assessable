"""Check a private grade review build against public source without printing items."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import unicodedata


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique(rows, key):
    rows = list(rows)
    values = [key(row) for row in rows]
    require(len(values) == len(set(values)), "Duplicate identifier")
    return dict(zip(values, rows))


def check(bundle, strict, grade=4):
    sources = Path(__file__).resolve().parents[1] / f"grade-{grade}-v2"
    unit_key = lambda u: (u["subject"], u["slug"])
    authored = unique((u for p in sources.glob("*.json") for u in read(p)["units"]), unit_key)
    units = unique(read(bundle / "import.json")["units"], unit_key)
    require(units.keys() == authored.keys(), "Review and source units differ")
    queue = unique(read(bundle / "narration-queue.json"),
                   lambda r: (r["subject"], r["unit"], r["topic"], r["language"]))
    prompts = set()
    papers = Counter()
    forms = rounds = scripts = 0

    def record(row, languages, where):
        require(set(row) == languages, f"Missing or unexpected prompt language in {where}")
        for lang, value in row.items():
            words = re.findall(r"\w+|●+", unicodedata.normalize("NFKC", value.casefold()))
            key = lang, tuple(words)
            require(words and key not in prompts, f"Empty or repeated {lang} prompt in {where}")
            prompts.add(key)

    for key, unit in units.items():
        subject, slug = key
        languages = {"english": {"en"}, "urdu": {"ur"}}.get(subject, {"en", "ps"})
        source = authored[key]
        for field, value in source.items():
            if field not in {"illustration", "homework"}:
                require(value == unit[field], f"Stale {field} in {slug}")
        require(source["objectives"] and unit["lessons"], f"Missing lesson or objective in {slug}")
        resources = unique(unit["resources"], lambda r: r["id"])
        kinds = Counter((r["kind"], r.get("language")) for r in resources.values())
        expected = Counter({("illustration", None): 1})
        for language in languages:
            expected["notes", language] = 1
            expected["homework", language] = 7
        require(kinds == expected, f"Resource count mismatch in {slug}")
        for lesson in unique(unit["lessons"], lambda l: l["id"]).values():
            require(languages <= lesson["body"].keys(), f"Missing lesson translation in {slug}")
            for lang, body in lesson["body"].items():
                entry = queue[subject, slug, lesson["id"], lang]
                require(entry["sourceHash"] == hashlib.sha256(body.encode()).hexdigest(),
                        f"Stale narration in {slug}")
                scripts += 1
        require(len(source["homework"]) == 7, f"Homework count in {slug}")
        for task in source["homework"]:
            record(task, languages, slug)
        activities = unique(unit["activities"], lambda a: a["id"])
        require(sum(len(a["rounds"]) for a in activities.values()) == 7, f"Round count in {slug}")
        for activity in activities.values():
            for task in unique(activity["rounds"], lambda r: r["id"]).values():
                record(task["prompt"], languages, slug)
                rounds += 1
        tests = unique(unit["assessments"], lambda a: a["slot"])
        require(set(tests) == {1, 2, 3}, f"Form slots in {slug}")
        forms += len(tests)
        exams = unique(unit.get("examinations", []), lambda a: a["slot"])
        require(not exams or (unit["position"] == 1 and set(exams) == {4, 5}), f"Exam slots in {slug}")
        papers[subject] += len(exams)
        for form in [*tests.values(), *exams.values()]:
            require(form["state"] == "published" and form["questions"], f"Inactive form in {slug}")
            for item in unique(form["questions"], lambda q: q["id"]).values():
                record(item["prompt"], languages, slug)
    require(scripts == len(queue), "Unlinked narration entries")
    print(f"{len(units)} units, {scripts} scripts, {rounds} rounds, {forms} forms, "
          f"{sum(papers.values())} exams, {len(prompts)} unique localized prompts")
    missing = sorted(subject for subject, count in papers.items() if count != 2)
    if missing:
        print("Exam gaps", ", ".join(missing))
    require(not strict or (len(papers) == 7 and not missing), "Incomplete exam coverage")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--require-all-papers", action="store_true")
    parser.add_argument("--grade", type=int, choices=range(2, 7), default=4)
    args = parser.parse_args()
    check(args.bundle, args.require_all_papers, args.grade)
