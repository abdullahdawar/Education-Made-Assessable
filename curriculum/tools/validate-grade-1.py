"""Audit a Grade 1 review bundle and report gaps independently of approval."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import sys
from assessment_prompt_audit import collisions

ROOT = Path(__file__).resolve().parents[2]
AUTHOR = ROOT / "curriculum/grade-1-v2"
SUBJECTS = {"mathematics":13,"english":12,"science":8,"urdu":12,"pakistan-studies":8,"islamiyat":10}
LANGUAGES = ("en","ps")


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def section_rows(unit):
    for index, lesson in enumerate(unit.get("lessons") or [], 1):
        id_ = lesson.get("id") or f"lesson-{index}"
        if lesson.get("sections"):
            yield from ((id_+"/"+item["id"],item["body"]) for item in lesson["sections"])
        else:
            yield id_, lesson["body"]


def validate(directory):
    units = read(directory / "import.json")["units"]
    track_path = directory/"tracks.json"
    tracks = read(track_path) if track_path.is_file() else []
    audio = {(a["Subject"],a["Unit"],a["Section"],a["Language"],a["Narrator"]):a for a in tracks}
    subjects = {name:dict(planning_target=target,units=[],examinations=0) for name,target in SUBJECTS.items()}
    errors = collisions(units)
    pending = []
    identified = set()
    for unit in units:
        subject, slug = unit["subject"], unit["slug"]
        if unit["grade"]!=1 or subject not in subjects:
            errors.append(f"unexpected course {subject}/{slug}")
            continue
        key = subject+"/"+slug
        slot = (subject,unit["position"])
        if key in identified or slot in identified:
            errors.append(f"duplicate unit ID or position {key}")
        identified.update((key,slot))
        row = dict(slug=slug,state=unit["state"],review="educator and fluent-speaker review pending",
                   topics=len(unit.get("lessons") or []), sections=[], objectives=sorted({a["reference"] for a in unit["objectives"]}),
                   activities=len(unit.get("activities") or []), notes=dict.fromkeys(LANGUAGES,0),
                   homework=dict.fromkeys(LANGUAGES,0), presentation=dict.fromkeys(LANGUAGES,0),
                   narration=dict.fromkeys(LANGUAGES,0), assessments=0, questions=0, exam_questions=0,
                   illustrations=0, missing_assets=[])
        sections = list(section_rows(unit))
        if len(sections)!=len({section for section,_ in sections}):
            errors.append(f"{key}: duplicate topic/section ID")
        for section, body in sections:
            row["sections"].append(section)
            for lang in LANGUAGES:
                text = body.get(lang, "")
                row["presentation"][lang] += bool(text.strip())
                for speaker in ("bella","adam") if lang=="en" else ("mangal-paktika",):
                    asset = audio.get((subject,slug,section,lang,speaker))
                    if asset and asset["SourceHash"] == hashlib.sha256(text.encode()).hexdigest() and (directory/asset["Path"]).is_file() and hashlib.sha256((directory/asset["Path"]).read_bytes()).hexdigest()==asset["AudioHash"]:
                        row["narration"][lang] += 1
                    else:
                        reason = "source review or generation pending"
                        if lang == "ps" and re.search(r"[A-Za-z]",text):
                            reason = "mixed-script narration requires a compatible provider or separately sourced segments"
                        pending.append(dict(subject=subject,unit=slug,section=section,language=lang,narrator=speaker,reason=reason))
        seen_assets=set()
        for resource in unit.get("resources") or []:
            id_=resource["id"]
            relative=Path(resource["path"])
            if id_ in seen_assets or relative.is_absolute() or ".." in relative.parts or not (directory/relative).is_file():
                row["missing_assets"].append(resource["path"])
            seen_assets.add(id_)
            lang=resource.get("language")
            field={"notes":"notes","homework":"homework"}.get(resource["kind"])
            if field and lang in LANGUAGES: row[field][lang]+=1
            if resource["kind"]=="illustration": row["illustrations"]+=1
        assessments=[a for a in (unit.get("assessments") or []) if a["state"]=="published" and a.get("questions")]
        exams=[a for a in (unit.get("examinations") or []) if a["state"]=="published" and a.get("questions")]
        row["assessments"]=len({exam["slot"] for exam in assessments})
        row["questions"]=sum(len(a["questions"]) for a in assessments)
        row["exam_questions"]=sum(len(a["questions"]) for a in exams)
        subjects[subject]["examinations"] += len({exam["slot"] for exam in exams})
        subjects[subject]["units"].append(row)
        checks={
            "objectives":bool(row["objectives"]), "topics":bool(sections), "illustrations":bool(row["illustrations"]),
            "activities":bool(row["activities"]), "bilingual notes":all(row["notes"].values()),
            "seven homework files per locale":all(count==7 for count in row["homework"].values()),
            "three usable assessments":row["assessments"]==3, "resource paths":not row["missing_assets"],
            "complete bilingual presentation":bool(sections) and all(count==len(sections) for count in row["presentation"].values()),
            "local access":unit["state"]=="published",
        }
        row["gaps"]=[requirement for requirement,passed in checks.items() if not passed]
        errors.extend(f"{key}: {item}" for item in row["gaps"])
    for subject, data in subjects.items():
        rows = data["units"]
        data["unit_count"]=len(rows)
        data["topic_count"]=sum(row["topics"] for row in rows)
        data["reference_coverage"]=sorted({scope for row in rows for scope in row["objectives"]})
        roadmap=ROOT/f"docs/grade-1-{subject}-curriculum-roadmap.md"
        expected=set()
        if roadmap.is_file():
            expected=set(re.findall(r"(?m)^\| `?\*?(1[A-Za-z]+\.\d{2})`?\*?\s*\|",roadmap.read_text()))
        covered={code.lstrip("*") for code in data["reference_coverage"]}
        data["reference_check"]={"expected":sorted(expected),"mapped":sorted(expected & covered),
                                 "unmapped":sorted(expected-covered)}
        if expected-covered:
            errors.append(f"{subject}: {len(expected-covered)} roadmap references unmapped")
        source=AUTHOR/f"{subject}.json"
        data["sources"]=read(source).get("sources",[]) if source.is_file() else []
        data["counts"]={field:sum(row[field] for row in rows) for field in
                        ("activities","assessments","questions","exam_questions","illustrations")}
        for field in ("homework","notes","narration"):
            data["counts"][field]=dict(Counter({lang:sum(row[field][lang] for row in rows) for lang in LANGUAGES}))
        if len(rows)!=data["planning_target"]:
            errors.append(f"{subject}: {len(rows)} units against planning target {data['planning_target']}")
        if data["examinations"]!=2:
            errors.append(f"{subject}: {data['examinations']} published review examinations")
    return {"review_scope":"isolated local development; independent educator and translation review pending",
            "development_checks_passed":not errors,"subjects":subjects,"errors":errors,"pending_audio":pending}


def markdown(report):
    out=["# Grade 1 curriculum coverage matrix","",
         "Curriculum references below show declared source mappings and inventory. Alignment and age suitability require educator review.","",
         "| Subject | Units | Topics | Worksheets EN / PS | Tests | Exams | Sound EN / PS |",
         "| --- | ---: | ---: | ---: | ---: | ---: | ---: |"]
    for name,data in report["subjects"].items():
        counts=data["counts"]
        out.append(f"| {name} | {data['unit_count']} | {data['topic_count']} | {counts['homework']['en']} / {counts['homework']['ps']} | {counts['assessments']} | {data['examinations']} | {counts['narration']['en']} / {counts['narration']['ps']} |")
    for name,data in report["subjects"].items():
        out.extend(("",f"## {name}",""))
        for source in data["sources"]:
            out.append(f"- {source.get('title','Curriculum source')}, {source.get('edition','edition pending')}. [Source]({source['url']})")
        check=data["reference_check"]
        if check["expected"]:
            out.append(f"\nRoadmap objective references mapped: {len(check['mapped'])}/{len(check['expected'])}.")
        out.extend(("", "| Unit | References | Topics | Homework EN / PS | Digital tests | Open gaps |",
                    "| --- | --- | ---: | ---: | ---: | --- |"))
        for row in data["units"]:
            out.append(f"| {row['slug']} | {', '.join(row['objectives'])} | {row['topics']} | {row['homework']['en']} / {row['homework']['ps']} | {row['assessments']} | {', '.join(row['gaps']) or '—'} |")
    return "\n".join(out)+"\n"


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("review",type=Path)
    parser.add_argument("--inventory",type=Path,required=True)
    parser.add_argument("--matrix",type=Path,required=True)
    args=parser.parse_args()
    report=validate(args.review)
    args.inventory.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    args.matrix.write_text(markdown(report),encoding="utf-8")
    for error in report["errors"]:
        print(error)
    print(f"{len(report['errors'])} structural gaps; {len(report['pending_audio'])} pending recordings")
    sys.exit(bool(report["errors"]))
