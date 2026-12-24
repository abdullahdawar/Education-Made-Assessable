"""Build private Grade 2 readers using pinned public fields and local resource comparisons."""
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from convert import ROOT, localized

PIN = "1491217e481a1239138780c8d6b1340ea762a627"


def source(path):
    return json.loads(subprocess.check_output(["git", "show", PIN + ":" + path], cwd=ROOT))


def check(ok, context):
    if not ok:
        raise ValueError(context)


def practice(unit, languages):
    rounds, held = [], Counter()
    for activity in unit["activities"]:
        if activity["type"] == "specialized":
            held["specialized"] += 7
            continue
        for r in activity["rounds"]:
            if unit["subject"] == "islamiyat":
                held["religiousReview"] += 1
                continue
            if r.get("resourceId"):
                held["illustrationRequired"] += 1
                continue
            options = r["choices"]
            order = [c["id"] for c in options]
            take = len(r["answer"])
            if len(order) ** take > 256 or take > 4 or len(order) > 6:
                held["selectionLimit"] += 1
                continue
            check(len(set(order)) == len(order), unit["slug"])
            labels = [localized(c["label"]) for c in options]
            fields = [localized(r[k]) for k in ("prompt", "hint", "explanation")]
            check(all(set(languages) <= set(x) for x in labels + fields), unit["slug"])
            rounds.append(dict(id=r["id"], prompt=fields[0], hint=fields[1], explain=fields[2],
                               tiles=labels, take=take, solution=[order.index(v) for v in r["answer"]]))
    check(len(rounds)+sum(held.values()) == 7, unit["slug"])
    return rounds, held


def main(dest, assets):
    local = ROOT / "output/local/int"
    check(dest.parent == local and dest.name.startswith("g2-") and not any(dest.iterdir()), "output")
    review = Path(os.environ["EMA_G2_REVIEW"]).resolve()
    inventory = source("docs/grade-2-content-inventory.json")["subjects"]
    audit = []
    for subject, expected in inventory.items():
        name = "g2-" + subject
        book = json.loads((local / "projection-23" / (name+".json")).read_text())
        check(book["course"] == name and book["revision"] == 3 and book["mode"] == "reader", name)
        units = source("curriculum/grade-2-v2/"+subject+".json")["units"]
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
                rel=Path("resources")/("grade-2-"+slug+"-review")/file
                for base in (assets,review):
                    check((base/rel).resolve().is_relative_to(base/"resources"),slug)
                raw=(assets/rel).read_bytes()
                check(raw==(review/rel).read_bytes() and raw, str(rel))
                resources.append(dict(path=str(rel),bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest()))
            rounds,held=practice(u,languages)
            out.append(dict(id=slug,label=localized(u["label"]),pages=pages,programs=[],practice=rounds))
            audit.append(dict(course=name,unit=slug,pages=len(pages),languages=languages,
                              activityRounds=len(rounds),held=held,resources=resources))
        payload=dict(course=name,mode="reader",revision=3,title="Grade 2 · "+subject.replace("-"," ").title(),units=out)
        (dest/(name+".json")).write_text(json.dumps(payload,ensure_ascii=False,separators=(",",":")))
    check(len(audit)==60 and sum(len(u["resources"]) for u in audit)==844,"inventory")
    (dest/"audit.json").write_text(json.dumps(audit,indent=2)+"\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve())
