"""Build only a private test candidate. Inputs are public lesson and student fields."""
from pathlib import Path
import json
import subprocess
import sys
from xml.etree import ElementTree
from pypdf import PdfReader, PdfWriter
from convert import ROOT, source, legacy, localized

FIGURES = {"clock-hands.svg", "categorical-sorts.svg"}
LANGS = ("en", "ps")


def export_pdf(src, dst, worksheets):
    reader = PdfReader(src)
    if reader.is_encrypted or not reader.pages:
        raise ValueError(src.name)
    if worksheets and len(reader.pages) != 10:
        raise ValueError("Unreviewed worksheet layout")
    # Copy only student worksheet pages 1–7. Never copy outlines, attachments,
    # actions, annotations or the three test pages.
    writer = PdfWriter()
    for i in range(7 if worksheets else len(reader.pages)):
        writer.add_page(reader.pages[i], excluded_keys=["/Annots", "/AA", "/Metadata", "/PieceInfo"])
    with dst.open("xb") as f:
        writer.write(f)


def main(out):
    if not out.name.startswith("reference-") or out.parent != ROOT / "output/local/int" or any(out.iterdir()):
        raise ValueError("Require a fresh integration directory")
    pack = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
        "import {pack} from './src/course.ts'; console.log(JSON.stringify(pack))"], cwd=ROOT/"mobile"))
    units = []
    for n, (slug, title, pages) in enumerate(legacy("mathematics"), 1):
        prefix = ["counting", "number-names"][n-1] if n <= 2 else f"maths-{n:02}"
        unit = dict(pack["units"][n-1]) if n <= 2 else {"id": slug, "forms": []}
        unit["documents"] = {}
        for lang in LANGS:
            docs = {}
            for category, suffix in [("notes","notes"), ("homework","worksheets-and-tests")]:
                path = f"{prefix}-{lang}-{category}.pdf"
                export_pdf(ROOT / "output/pdf" / f"grade-1-{prefix}-{lang}-{suffix}.pdf", out/path, category=="homework")
                docs[category] = path
            unit["documents"][lang] = docs
        if n == 1:
            bodies = pages[0]["body"]
            raw = subprocess.check_output(["node","--input-type=module","-e",
                "import {countingRounds} from './frontend/src/games/rounds.ts';console.log(JSON.stringify(countingRounds))"],cwd=ROOT)
            unit["tasks"] = [dict(mode=r["layout"],count=r["count"],choices=r["choices"],object=r["object"]) for r in json.loads(raw)]
            # Use public game configurations, independent of legacy test prompts.
            unit["forms"] = [
                {"id": f"tray-{i}", "version": 1, "task": i,
                 "question": "Count the objects", "choices": list(map(str, unit["tasks"][i]["choices"])),
                 "correct": str(unit["tasks"][i]["count"])} for i in (1, 4)
            ]
        else:
            data = json.loads(source("grade-1-mathematics-number-names.json" if n==2 else f"grade-1-maths/{n}.json",1))
            bodies = {lang:"\n\n".join("\n".join(l[k][lang] for k in ("title","model","explain","diagram","example","check") if k in l) for l in data["lessons"]) for lang in LANGS}
            unit["checks"] = [localized(lesson["check"]) for lesson in data["lessons"] if "check" in lesson]
            if n == 2:
                # Public NumberExplorer modes, scoped to the publisher rather than the app.
                unit["tasks"] = []
                for mode, counts in [("names",[0,7,12,16,20]), ("order",[1,6,11,18]), ("quick",range(1,11)), ("estimate",[8,13,17,20])]:
                    for count in counts:
                        start = max(0,min(18,count-1))
                        choices = list(range(start,start+3))
                        offset = count%3
                        unit["tasks"].append(dict(mode=mode,count=count,choices=choices[offset:]+choices[:offset]))
                unit["models"] = [{"columns":3, "cells":9, "filled":[0,2,4,6,8]}, {"columns":5, "cells":10, "filled":list(range(8))}, {"columns":5, "cells":15, "filled":[i for i in range(15) if i not in (3,11)]}]
                unit["numberNames"] = {lang:data["names"][lang] for lang in LANGS}
            else:
                rounds = []
                for i, r in enumerate(data["rounds"]):
                    activity = {k:r[k] for k in ("prompt","tiles","take","solution","hint","explain","grid") if k in r}
                    activity["id"] = f"round-{i+1}"
                    rounds.append(activity)
                unit["rounds"] = rounds
                for r in rounds[:2]:
                    import itertools
                    # Exact ordered tile indices remain one bounded choice on the wire.
                    choices = [".".join(map(str, c)) for c in itertools.product(range(len(r["tiles"])), repeat=r["take"])]
                    unit["forms"].append({"id":r["id"],"version":1,"round":r["id"],"question":r["prompt"]["en"],"choices":choices,"correct":".".join(map(str,r["solution"]))})
                for l in data["lessons"]:
                    if "visual" in l:
                        name=l["visual"]["file"]
                        if name not in FIGURES:
                            raise ValueError(name)
                        raw=source("grade-1-maths/figures/"+name,1)
                        if ElementTree.fromstring(raw).tag!="{http://www.w3.org/2000/svg}svg":
                            raise ValueError(name)
                        (out/name).write_text(raw, encoding="utf8")
                        unit["illustration"]=name
                        unit["alt"]=localized(l["visual"]["alt"])
        unit.update(title=title["en"],lesson=bodies["en"],translations={"ps":{"title":title["ps"],"lesson":bodies["ps"]}})
        units.append(unit)
    pack["units"]=units
    (out/"course.json").write_text(json.dumps(pack, ensure_ascii=False, separators=(",",":")),encoding="utf8")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
