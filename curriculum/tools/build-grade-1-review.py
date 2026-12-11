"""Build an isolated Grade 1 review bundle from legacy and authored coursework."""
import argparse
import copy
from legacy_grade1_visuals import legacy_illustration
from assessment_prompt_audit import collisions
import html
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUTHOR = ROOT / "curriculum/grade-1-v2"
SUBJECTS = ("mathematics", "english", "science", "urdu", "pakistan-studies", "islamiyat")


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, obj):
    with tempfile.NamedTemporaryFile(mode="w",encoding="utf-8",dir=path.parent,delete=False) as stream:
        json.dump(obj,stream,ensure_ascii=False,indent=2)
        stream.write("\n")
    Path(stream.name).replace(path)


def story_paragraphs(text):
    return "".join(f"<p>{html.escape(line)}</p>" for line in text.split("\n") if line.strip())


def page(title, label, lang, body):
    direction = "rtl" if lang in ("ps", "ur") else "ltr"
    urdu_type = 'body{font-family:"Noto Nastaliq Urdu","Geeza Pro","Noto Sans Arabic",sans-serif;line-height:1.85}' if lang == "ur" else ""

    return f"""<!doctype html><html lang="{lang}" dir="{direction}"><meta charset="utf-8">
<title>{html.escape(title)}</title><style>
 @page {{size:A4;margin:17mm}} *{{box-sizing:border-box}}
 body{{font: 13pt/1.6 system-ui,"Geeza Pro","Noto Sans Arabic",sans-serif;color:#20362a}}
 h1{{font-size:25pt;line-height:1.3;margin:0 0 6mm}} h2{{font-size:16pt;margin:8mm 0 2mm}}
 header{{font-weight:650;border-bottom:2px solid #315744;margin-bottom:7mm;padding-bottom:3mm}}
 p{{white-space:pre-wrap;orphans:2;widows:2}} .line{{height:12mm;border-bottom:1px solid #96a29a}}
 .workbox{{margin-top:6mm;height:46mm;border:1px solid #96a29a;border-radius:3mm}}
 img{{display:block;max-width:100%;max-height:69mm;margin:6mm auto;object-fit:contain}}
 {urdu_type}</style><header>{html.escape(label)}</header><h1>{html.escape(title)}</h1>{body}</html>"""


def english_topics(unit):
    """Keep target-language examples intact and align legacy blocks by role."""
    if unit["position"] == 1 or len(unit["lessons"]) != 1:
        return
    lesson = unit["lessons"][0]
    blocks = {lang: re.split(r"\n\s*\n", lesson["body"][lang]) for lang in ("en", "ps")}
    if len(blocks["en"]) != len(blocks["ps"]) or len(blocks["en"]) < 5:
        raise ValueError(f"{unit['slug']}: verify bilingual paragraph alignment")
    count = len(blocks["en"])
    end = count - (2 if blocks["en"][-1].startswith("Recorded audio is pending") else 1)
    topics = [
        ("concept", lesson["label"], 0, 1),
        ("reading-and-example", {"en":"English reading and worked example","ps":"انګلیسي لوست او حل شوې بېلګه"}, 1, end-1),
        ("practice", {"en":"Independent practice","ps":"خپلواک تمرین"}, end-1, end),
        ("adult-observation", {"en":"Practice with an adult","ps":"له مشر سره تمرین"}, end, count),
    ]
    unit["lessons"] = [dict(id=id_, label=label,
                           body={lang:"\n\n".join(parts[start:stop]) for lang,parts in blocks.items()})
                       for id_,label,start,stop in topics]


def print_lesson(topic, lang):
    body = topic["body"]
    arabic = body.get("ar")
    quotation = f'<blockquote lang="ar" dir="rtl" style="white-space:pre-line">{html.escape(arabic)}</blockquote>' if arabic else ""
    return f'<h2>{html.escape(topic["label"][lang])}</h2>{story_paragraphs(body[lang])}{quotation}'


def materialize(unit, authored, output, jobs, languages=("en", "ps")):
    unit["resources"] = list(unit.get("resources") or [])
    directory = Path("resources") / f'grade-{unit["grade"]}-{unit["slug"]}-review'
    (output / directory).mkdir(parents=True, exist_ok=True)

    def asset(kind, key, label, name, lang=None):
        item = dict(id=key, kind=kind, label=label, path=(directory / name).as_posix())
        if lang:
            item["language"] = lang
        if any(resource["id"] == key for resource in unit["resources"]):
            raise ValueError(f"duplicate resource {unit['slug']}/{key}")
        unit["resources"].append(item)

    illustration = authored.get("illustration")
    diagram = ""
    if illustration:
        svg = illustration["svg"]
        (output / directory / "illustration.svg").write_text(svg, encoding="utf-8")
        asset("illustration", "review-illustration", illustration["label"], "illustration.svg")
        diagram = '<img src="illustration.svg" alt="">'
    for lang in languages:
        title = unit["label"][lang]
        if not any(r["kind"] == "notes" and r.get("language") == lang for r in unit["resources"]):
            label = {"ur": "درسی نوٹس"} if lang == "ur" else {"en":"Lecture notes", "ps":"درسي یادښتونه"}
            body = diagram + "".join(
                print_lesson(topic, lang)
                for topic in unit["lessons"]
            )
            name = f"lecture-{lang}.pdf"
            asset("notes", f"review-notes-{lang}", label, name, lang)
            jobs.append((output / directory / name, page(title, label[lang], lang, body)))
        worksheets = authored.get("homework", [])
        original = [r for r in unit["resources"] if r["kind"]=="homework" and r.get("language")==lang]
        if worksheets and not original:
            if len(worksheets) != 7 or len({item[lang] for item in worksheets}) != 7:
                raise ValueError(f"{unit['slug']}: seven distinct {lang} worksheet prompts required")
            for i, worksheet in enumerate(worksheets, 1):
                label = {"ur": f"گھر کا کام {i}"} if lang == "ur" else {"en":f"Homework {i}", "ps":f"کورنی کار {i}"}
                name = f"homework-{lang}-{i}.pdf"
                name_label = {"en":"Name", "ps":"نوم", "ur":"نام"}[lang]
                body = f"<p>{name_label} ____________________________</p>" + diagram
                body += story_paragraphs(worksheet[lang]) + '<div class="workbox"></div>' + '<div class="line"></div>' * 2
                asset("homework", f"review-homework-{lang}-{i}", label, name, lang)
                jobs.append((output / directory / name, page(title, label[lang], lang, body)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("legacy", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--private-assessments", type=Path, default=ROOT / "output/local/grade1-authored")
    parser.add_argument("--playwright", type=Path, default=ROOT / "output/local/browser-tools")
    parser.add_argument("--chrome", type=Path)
    parser.add_argument("--narration", type=Path)
    args = parser.parse_args()
    if not args.output.resolve().is_relative_to(ROOT / "output/local"):
        parser.error("isolated review output must be under output/local")
    args.output.mkdir(parents=True, exist_ok=True)
    shutil.copytree(args.legacy / "resources", args.output / "resources", dirs_exist_ok=True)
    bundle = load(args.legacy / "import.json")
    index = {(u["subject"],u["slug"]):u for u in bundle["units"]}
    jobs = []
    private = {subject: load(args.private_assessments / f"{subject}.json") for subject in SUBJECTS
               if (args.private_assessments / f"{subject}.json").exists()}
    for source in sorted(AUTHOR.glob("*.json")):
        for authored in load(source)["units"]:
            key = authored["subject"], authored["slug"]
            if key[0] not in SUBJECTS or authored["grade"] != 1:
                raise ValueError(f"invalid Grade 1 review unit {key}")
            if key not in index:
                index[key] = {k:copy.deepcopy(v) for k,v in authored.items()
                              if k not in ("homework","illustration","assessments")}
            unit = index[key]
            materialize(unit, authored, args.output, jobs)
            unit["state"] = "published"
    for unit in index.values():
        if unit["subject"] == "english":
            english_topics(unit)
        if unit["subject"] in ("mathematics","english") and not any(r["kind"]=="illustration" for r in unit["resources"]):
            if illustration := legacy_illustration(unit):
                materialize(unit, {"illustration":illustration}, args.output, jobs)
        assessments = private.get(unit["subject"], {}).get(unit["slug"])
        if assessments is not None:
            unit["assessments"] = assessments
        exams = private.get(unit["subject"], {}).get("$examinations")
        if unit["position"] == 1 and exams is not None:
            unit["examinations"] = exams
    findings = collisions(index.values())
    if findings:
        raise ValueError("Assessment prompt overlaps:\n" + "\n".join(findings))
    rendered = []
    if jobs:
        targets = []
        cache_path = args.output / "print-cache.json"
        cache = load(cache_path) if cache_path.is_file() else {}
        for pdf, markup in jobs:
            key = pdf.relative_to(args.output).as_posix()
            contents = markup.encode()
            illustration = pdf.parent / "illustration.svg"
            if 'src="illustration.svg"' in markup and illustration.is_file():
                contents += illustration.read_bytes()
            fingerprint = hashlib.sha256(contents).hexdigest()
            if pdf.is_file() and cache.get(key) == [fingerprint, hashlib.sha256(pdf.read_bytes()).hexdigest()]:
                continue
            rendered.append((pdf, key, fingerprint))
            source = pdf.with_suffix(".html")
            source.write_text(markup, encoding="utf-8")
            targets.append([str(source.resolve()),str(pdf.resolve())])
        job_file = args.output / "print-jobs.json"
        write(job_file,targets)
        command = ["node", str(Path(__file__).with_name("print-grade-1-review.mjs")), str(job_file), str(args.playwright)]
        if args.chrome:
            command.append(str(args.chrome))
        if targets:
            subprocess.run(command,check=True)
            for pdf,key,fingerprint in rendered:
                cache[key]=[fingerprint,hashlib.sha256(pdf.read_bytes()).hexdigest()]
                pdf.with_suffix(".html").unlink()
            write(cache_path,cache)
        job_file.unlink()
    write(args.output / "import.json", {"units":sorted(index.values(), key=lambda u:(u["subject"],u["position"]))})
    if args.narration:
        recordings = []
        for track in load(args.narration / "tracks.json"):
            unit = index.get((track["Subject"], track["Unit"]))
            if not unit or unit["state"] != "published":
                continue
            for i, topic in enumerate(unit["lessons"], 1):
                topic_id = topic.get("id") or f"lesson-{i}"
                sections = [(topic_id, topic.get("body", {}))]
                if topic.get("sections"):
                    sections = [(topic_id + "/" + item["id"], item["body"]) for item in topic["sections"]]
                for key, body in sections:
                    value = body.get(track["Language"], "")
                    if key != track["Section"] or hashlib.sha256(value.encode()).hexdigest() != track["SourceHash"]:
                        continue
                    relative = Path(track["Path"])
                    if relative.parts[0] != "audio" or ".." in relative.parts:
                        raise ValueError("invalid narration asset path")
                    target = args.output / relative
                    target.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(args.narration / relative, target)
                    recordings.append(track)
        write(args.output / "tracks.json", recordings)
    print(f"Prepared {len(index)} units with {len(rendered)} newly rendered PDFs ({len(jobs)} generated-source PDFs) for isolated local review")


if __name__ == "__main__":
    main()
