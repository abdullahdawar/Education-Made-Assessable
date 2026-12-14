"""Reprint changed Pashto review notes while leaving shared assets intact."""
import argparse
import base64
import hashlib
import html
import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile

TOOLS = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location("grade1_review", TOOLS / "build-grade-1-review.py")
REVIEW = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(REVIEW)


def legacy_layout(unit, baseline):
    """Use the original Mathematics layouts and artwork for targeted prose changes."""
    slug = unit["slug"]
    if slug != "number-names" and slug not in {f"maths-{number:02d}" for number in range(3, 14)}:
        return None
    changed = {i: lesson["body"]["ps"] for i, (lesson, old) in
               enumerate(zip(unit["lessons"], baseline["lessons"], strict=True), 1)
               if lesson["body"]["ps"] != old["body"]["ps"]}
    if slug == "number-names":
        spec = importlib.util.spec_from_file_location("number_names_print", TOOLS / "build-number-names-pdfs.py")
        renderer = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(renderer)
        pages = renderer.notes_pages("ps", changed)
    else:
        spec = importlib.util.spec_from_file_location("maths_print", TOOLS / "build-maths-pdfs.py")
        renderer = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(renderer)
        pages = renderer.pages(renderer.load(int(slug[-2:])), "ps", changed)["notes"]
    return ('<!doctype html><html lang="ps" dir="rtl"><meta charset="utf-8">'
            f'<style>{renderer.STYLE}</style><body>{"".join(pages)}</body></html>')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("original", type=Path)
    parser.add_argument("staged", type=Path)
    parser.add_argument("assets", type=Path)
    parser.add_argument("--playwright", required=True, type=Path)
    parser.add_argument("--chrome", required=True, type=Path)
    args = parser.parse_args()
    source = REVIEW.load(args.original)
    bundle = REVIEW.load(args.staged)
    previous = {(u["subject"],u["slug"]):u for u in source["units"]}
    jobs, held = [], []
    with tempfile.TemporaryDirectory() as tmp:
        scratch = Path(tmp)
        for unit in bundle["units"]:
            baseline = previous[unit["subject"],unit["slug"]]
            if [r["body"].get("ps") for r in unit["lessons"]] == [r["body"].get("ps") for r in baseline["lessons"]]:
                continue
            resource = next((r for r in unit["resources"] if r["kind"] == "notes" and r.get("language") == "ps"),None)
            legacy = legacy_layout(unit, baseline) if resource and resource["id"] == "ps-notes" else None
            if not resource or (resource["id"] != "review-notes-ps" and legacy is None):
                held.append(unit["slug"])
                continue
            visual = next((r for r in unit["resources"] if r["kind"] == "illustration"),None)
            body = ""
            if visual:
                svg = (args.assets / visual["path"]).read_bytes()
                body += '<img alt="" src="data:image/svg+xml;base64,' + base64.b64encode(svg).decode() + '">'
            for topic in unit["lessons"]:
                heading = html.escape(topic["label"]["ps"])
                body += f"<h2>{heading}</h2>" + REVIEW.story_paragraphs(topic["body"]["ps"])
            markup = legacy or REVIEW.page(unit["label"]["ps"],"درسي یادښتونه","ps",body)
            revision = hashlib.sha256(markup.encode()).hexdigest()[:12]
            path = Path("resources") / "grade1-omnivoice" / f'{unit["slug"]}-{revision}.pdf'
            pdf = args.assets/path
            resource["path"] = path.as_posix()
            if pdf.is_file():
                continue
            pdf.parent.mkdir(parents=True,exist_ok=True)
            draft = scratch/(pdf.stem+".html")
            draft.write_text(markup,encoding="utf-8")
            jobs.append([str(draft.resolve()),str(pdf.resolve())])
        plans = REVIEW.load(TOOLS.parent / "grade-1-v2/peshawari/plain-language.json")["worksheets"]
        indexed = {(u["subject"],u["slug"]):u for u in bundle["units"]}
        for plan in plans:
            unit = indexed[plan["subject"],plan["unit"]]
            authors = REVIEW.load(TOOLS.parent / "grade-1-v2" / (plan["subject"]+".json"))
            original = next(row for row in authors["units"] if row["slug"] == plan["unit"])
            index = plan["number"]
            if original["homework"][index-1]["ps"] != plan["previous"]:
                raise ValueError(f"Stale worksheet source {plan['unit']}/{index}")
            resource = next(r for r in unit["resources"] if r["id"] == f"review-homework-ps-{index}")
            visual = next((r for r in unit["resources"] if r["kind"] == "illustration"),None)
            body = "<p>نوم ____________________________</p>"
            if visual:
                picture = base64.b64encode((args.assets / visual["path"]).read_bytes()).decode()
                body += '<img alt="" src="data:image/svg+xml;base64,' + picture + '">'
            body += REVIEW.story_paragraphs(plan["simplified"]) + '<div class="workbox"></div>' + '<div class="line"></div>' * 2
            markup = REVIEW.page(unit["label"]["ps"],f"کورنی کار {index}","ps",body)
            revision = hashlib.sha256(markup.encode()).hexdigest()[:12]
            path = Path("resources") / "grade1-omnivoice" / f'{unit["slug"]}-homework-{index}-{revision}.pdf'
            pdf = args.assets/path
            resource["path"] = path.as_posix()
            if pdf.is_file():
                continue
            pdf.parent.mkdir(parents=True,exist_ok=True)
            draft = scratch/(pdf.stem+".html")
            draft.write_text(markup,encoding="utf-8")
            jobs.append([str(draft.resolve()),str(pdf.resolve())])
        if jobs:
            manifest = scratch/"jobs.json"
            manifest.write_text(json.dumps(jobs))
            subprocess.run(["node",TOOLS/"print-grade-1-review.mjs",manifest,args.playwright,args.chrome],check=True)
    REVIEW.write(args.staged,bundle)
    print(f"Rendered {len(jobs)} revised Pashto PDFs. Legacy notes PDFs held: {', '.join(held)}")


if __name__ == "__main__":
    main()
