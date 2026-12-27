"""Build private Grades 2–6 readers using pinned public fields and local resource comparisons."""
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from convert import ROOT, localized

PIN = "1491217e481a1239138780c8d6b1340ea762a627"


def source(path, pin=PIN):
    return json.loads(subprocess.check_output(["git", "show", pin + ":" + path], cwd=ROOT))


def check(ok, context):
    if not ok:
        raise ValueError(context)


def practice(unit, languages, grade=None, *, reviewed_picture=None):
    # Opt in only after independently mapping a reviewed Grade 2 Science raster.
    # Existing callers continue withholding resource-dependent rounds.
    if reviewed_picture is not None:
        check(grade == 2 and unit["subject"] == "science" and isinstance(reviewed_picture, str)
              and reviewed_picture.strip(), "unsupported picture mapping")
    rounds, held = [], Counter()
    for activity in unit["activities"]:
        if activity["type"] == "specialized":
            held["specialized"] += 7
            continue
        for r in activity["rounds"]:
            if unit["subject"] == "islamiyat":
                held["religiousReview"] += 1
                continue
            if reviewed_picture is not None:
                check(r.get("resourceId") == reviewed_picture, "picture mismatch")
            elif r.get("resourceId"):
                held["illustrationRequired"] += 1
                continue
            options = r["choices"]
            order = [c["id"] for c in options]
            answer = [r["answer"]] if isinstance(r["answer"],str) else r["answer"]
            take = len(answer)
            animal_slot = (reviewed_picture is not None and unit["slug"] == "animal-features"
                           and r["id"] == "round-5")
            if animal_slot:
                check(reviewed_picture == "review-illustration" and
                      activity.get("id") == "animal-feature-evidence" and
                      [row["id"] for row in activity["rounds"]] == [f"round-{n}" for n in range(1, 8)] and
                      (len(order), take) == (5, 4), "invalid Animal Features slot")
            local_four = grade == 2 and len(order) == 6 and take == 4
            local_five = (grade == 2 and unit["subject"] == "urdu" and take == 5 and
                          (unit["slug"], r["id"], len(order)) in {
                              ("urdu2-joining", "round-5", 6),
                              ("urdu2-joining", "round-7", 7),
                              ("urdu2-punctuation", "round-5", 7)})
            if not (animal_slot or local_four or local_five) and (take > 4 or len(order) > 6 or len(order) ** take > 256):
                held["selectionLimit"] += 1
                continue
            check(len(set(order)) == len(order), unit["slug"])
            labels = [localized(c["label"]) for c in options]
            fields = [localized(r[k]) for k in ("prompt", "hint")]
            solution = [order.index(v) for v in answer]
            fields.append(localized(r["explanation"]) if "explanation" in r else
                          {lang: " → ".join(labels[i][lang] for i in solution) for lang in languages})
            check(all(set(languages) <= set(x) for x in labels + fields), unit["slug"])
            rounds.append(dict(id=r["id"], prompt=fields[0], hint=fields[1], explain=fields[2],
                               tiles=labels, take=take, solution=solution))
            if reviewed_picture is not None:
                rounds[-1]["resourceId"] = reviewed_picture
    check(len(rounds)+sum(held.values()) == 7, unit["slug"])
    return rounds, held


def main(dest, assets, grade=2, pin=PIN, repair=None):
    check(grade in (2,3,5,6) or (grade==4 and repair), "grade")
    local = ROOT / "output/local/int"
    check(dest.parent == local and dest.name.startswith(f"g{grade}-") and not any(dest.iterdir()), "output")
    review = Path(os.environ[f"EMA_G{grade}_REVIEW"]).resolve()
    if grade in (5,6):
        manifest = source(f"docs/grade-{grade}-stream-b-inventory.json",pin)["units"]
        inventory = {}
        for row in manifest:
            counts = inventory.setdefault(row["course"],dict(units=0,lessonTopics=0))
            counts["units"] += 1
            counts["lessonTopics"] += len(row["lessons"])
        check(len(inventory)==7,"courses")
    else:
        inventory = source(f"docs/grade-{grade}-content-inventory.json",pin)["subjects"]
    audit = []
    for subject, expected in inventory.items():
        name = f"g{grade}-" + subject
        book = json.loads((local / "projection-23" / (name+".json")).read_text())
        check(book["course"] == name and book["revision"] == 3 and book["mode"] == "reader", name)
        units = source(f"curriculum/grade-{grade}-v2/"+subject+".json",pin)["units"]
        if repair:
            book = repair(book, units, dest)
            expected = dict(units=expected["publishedUnits"],lessonTopics=expected["topics"])
        check(len(units)==expected["units"] and sum(len(u["lessons"]) for u in units)==expected["lessonTopics"], name)
        languages = {"english":["en"], "urdu":["ur"]}.get(subject, ["en","ps"])
        out = []
        for i,(u, prior) in enumerate(zip(units,book["units"],strict=True),1):
            slug=u["slug"]
            check(u["position"]==i and u["subject"]==subject and prior["id"]==slug,slug)
            pages=[]
            for lesson in u["lessons"]:
                body=localized(lesson["body"])
                check(set(body)==set(languages),slug)
                pages.append(dict(id=lesson["id"], label=localized(lesson["label"]), body=body,
                                  hashes={k:hashlib.sha256(v.encode()).hexdigest() for k,v in body.items()}))
            check(pages==prior["pages"] and prior["label"]==localized(u["label"]),slug)
            files=["illustration.svg"]
            for lang in languages:
                files += [f"lecture-{lang}.pdf"]+[f"homework-{lang}-{n}.pdf" for n in range(1,8)]
            resources=[]
            for file in files:
                rel=Path("resources")/(f"grade-{grade}-"+slug+"-review")/file
                for base in (assets,review):
                    check((base/rel).resolve().is_relative_to(base/"resources"),slug)
                raw=(assets/rel).read_bytes()
                check(raw==(review/rel).read_bytes() and raw, str(rel))
                resources.append(dict(path=str(rel),bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest()))
            if grade in (5,6):
                row = manifest[len(audit)]
                check((row["course"],row["unit"],row["position"])==(subject,slug,i),slug)
                check(row["lessons"]==[dict(id=p["id"],sources={k:hashlib.sha256(v.encode()).hexdigest() for k,v in p["body"].items() if v}) for p in u["lessons"]],slug+" lessons")
                check(row["activities"]==u["activities"] and not prior["programs"],slug+" practice")
                check(resources==[{k:r[k] for k in ("path","bytes","sha256")} for r in row["resources"]],slug+" files")
            programs = prior["programs"]
            if programs:
                check(grade==4 and subject=="computer-science" and len(programs)==7,slug)
                rounds,held=[],{}
            else:
                rounds,held=practice(u,languages,grade)
            out.append(dict(id=slug,label=localized(u["label"]),pages=pages,programs=programs,practice=rounds))
            audit.append(dict(course=name,unit=slug,pages=len(pages),languages=languages,
                              activityRounds=len(rounds),programs=len(programs),held=held,resources=resources))
        payload=dict(course=name,mode="reader",revision=3,title=f"Grade {grade} · "+subject.replace("-"," ").title(),units=out)
        (dest/(name+".json")).write_text(json.dumps(payload,ensure_ascii=False,separators=(",",":")))
    check((len(audit),sum(len(u["resources"]) for u in audit))=={2:(60,844),3:(65,929),4:(72,1048),5:(61,917),6:(58,874)}[grade],"inventory")
    (dest/"audit.json").write_text(json.dumps(audit,indent=2)+"\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve())
