"""Repair the private reading snapshot without writing to the preserved input."""
import json
from pathlib import Path
import sys
from convert import localized, page
from g2 import check, main

PIN = "48320e3d8f7f00ecdbc53f72da8b4783d4c1806d"


def project_unit(unit):
    pages = [page(x["id"], x["label"], x["body"]) for x in unit["lessons"]]
    programs = []
    for activity in unit["activities"]:
        if activity["type"] != "visual-programming":
            continue
        for r in activity["rounds"]:
            p = r["program"]
            grid = {k:p[k] for k in ("columns","rows","start","goal","blocked","maxBlocks")}
            grid["commands"] = [{k:c[k] for k in ("direction","repeat")} for c in p["commands"]]
            programs.append(dict(id=activity["id"]+"-"+r["id"],prompt=localized(r["prompt"]),grid=grid))
    return dict(id=unit["slug"],label=localized(unit["label"]),pages=pages,programs=programs)


def repair(book, units, dest):
    previous = {u["id"]:u for u in book["units"]}
    check(len(previous)==len(book["units"]),book["course"])
    merged, added = [], []
    for unit in units:
        projected = project_unit(unit)
        slug = projected["id"]
        old = previous.pop(slug,None)
        if old is None:
            added.append(slug)
        else:
            check(old==projected,slug)
        merged.append(old or projected)
    check(not previous and len(added)=={"g4-islamiyat":9,"g4-pakistan-studies":1}.get(book["course"],0),book["course"])
    if added:
        book = dict(book,units=merged)
        (dest/("repair-"+book["course"]+".json")).write_text(json.dumps(book,ensure_ascii=False,separators=(",",":")))
        print(book["course"],"added",*added)
    return book


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve(),4,PIN,repair)
