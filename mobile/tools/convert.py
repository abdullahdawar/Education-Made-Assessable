"""Generate unsigned, local reading candidates from tracked public lesson fields only."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "output/local/int/candidates"
G4 = "6c99dd04e19d22a0682ac5d7577545308f1b9edb"
subjects = "mathematics english science urdu pakistan-studies islamiyat computer-science".split()


def source(name, grade):
    if grade == 4:
        return subprocess.check_output(
            ["git", "show", G4 + ":curriculum/" + name], cwd=ROOT
        ).decode()
    return (ROOT / "curriculum" / name).read_text(encoding="utf8")


def localized(values):
    return {k: v for k, v in values.items() if k in ("en", "ur", "ps") and isinstance(v, str) and v.strip()}


def page(key, labels, bodies):
    body = localized(bodies)
    if not body:
        raise ValueError(key)
    return {"id": key, "label": localized(labels), "body": body,
            "hashes": {k: hashlib.sha256(v.encode()).hexdigest() for k, v in body.items()}}


def legacy(subject):
    if subject == "english":
        for n in range(1, 13):
            d = json.loads(source(f"grade-1-english/{n}.json", 1))
            title = {"en": d["title"], "ps": d["titlePs"]}
            yield f"english-{n}", title, [page(k, title, {"en": d[k]}) for k in ("intro", "text", "model") if d.get(k)]
        return
    text = source("grade-1-mathematics-counting.md", 1)
    lessons = text.split("\n## ")
    if "English lesson" not in lessons[1] or "`ps`" not in lessons[2] or "Seven worksheets" not in lessons[3]:
        raise ValueError("Unexpected counting lesson boundaries")
    title = {"en": "Counting collections", "ps": "شمېرل"}
    yield "counting", title, [page("counting", title, {lang: lessons[i].split("\n", 1)[1].strip() for i, lang in enumerate(["en", "ps"], 1)})]
    for n in range(2, 14):
        d = json.loads(source("grade-1-mathematics-number-names.json" if n == 2 else f"grade-1-maths/{n}.json", 1))
        pages = []
        for i, lesson in enumerate(d["lessons"]):
            for k in ("model", "explain", "example"):
                if isinstance(lesson.get(k), dict):
                    pages.append(page(str(lesson.get("id", i))+"-"+k, lesson["title"], lesson[k]))
        yield "names" if n == 2 else f"maths-{n}", d["title"], pages


def project(grade, subject):
    src = json.loads(source(f"grade-{grade}-v2/{subject}.json", grade))
    units = []
    if not src["units"] and grade == 1 and subject in ("mathematics", "english"):
        for slug, title, pages in legacy(subject):
            units.append({"id": slug, "label": localized(title), "pages": pages, "programs": []})
    for u in src["units"]:
        pages = [page(x["id"], x["label"], x["body"]) for x in u["lessons"]]
        programs = []
        for a in u.get("activities", []):
            if a.get("type") != "visual-programming":
                continue
            for r in a["rounds"]:
                p = r["program"]
                grid = {k: p[k] for k in ("columns", "rows", "start", "goal", "blocked", "maxBlocks")}
                grid["commands"] = [{k: cmd[k] for k in ("direction", "repeat")} for cmd in p["commands"]]
                programs.append({"id": a["id"]+"-"+r["id"], "prompt": localized(r["prompt"]), "grid": grid})
        units.append({"id": u["slug"], "label": localized(u["label"]), "pages": pages, "programs": programs})
    if not units or not all(u["pages"] for u in units):
        raise ValueError(subject)
    return {"course": f"g{grade}-{subject}", "title": f"Grade {grade} · {subject.replace('-', ' ').title()}",
            "revision": int(sys.argv[1]), "mode": "reader", "units": units}


if __name__ == "__main__":
    if len(sys.argv) > 2:
        if not sys.argv[2].startswith("projection-") or Path(sys.argv[2]).name != sys.argv[2]:
            raise ValueError("Expected an isolated test directory")
        OUT = OUT.parent / sys.argv[2]
    OUT.mkdir(parents=True, exist_ok=True)
    for g in range(1, 5):
        for subject in subjects[:6 if g < 4 else 7]:
            course = project(g, subject)
            data = json.dumps(course, ensure_ascii=False, separators=(",", ":")).encode()
            target = OUT / (course["course"]+".json")
            target.write_bytes(data)
            print(course["course"], len(course["units"]), sum(len(u["pages"]) for u in course["units"]), hashlib.sha256(data).hexdigest())
