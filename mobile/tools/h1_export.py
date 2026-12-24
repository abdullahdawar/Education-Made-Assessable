"""Private Grade 1 reader. Only the three pinned handoff files and B metadata."""
import hashlib
import json
from pathlib import Path
import sys
from h1 import ROOT, LOCAL, require
from convert import page

DOC = ROOT / "docs/architecture"
MAP = "210ee2714b6da981a47372d4448a82965069df8bcc8f8160bafdcb607d403785"
LESSONS = "416d17597ce879ee240f21ee7af6b661273380142286ada00c5b69db4d0311f9"
PRACTICE = "2d950e056d0076d58c016446c644b20e2f6744db3ea57883cb76f773a661a595"


def pinned(path, expected):
    raw = path.read_bytes()
    require(hashlib.sha256(raw).hexdigest() == expected, path.name)
    return json.loads(raw)


def local_round(r):
    choices = r["choices"]
    order = [c["id"] for c in choices]
    ids = r["localEvaluation"]
    picks = ids if isinstance(ids, list) else [ids]
    require(len(set(order)) == len(order) and 2 <= len(order) <= 6 and
            1 <= len(picks) <= 4 and len(order)**len(picks) <= 256, r["id"])
    solution = [order.index(v) for v in picks]
    tiles = [c["label"] for c in choices]
    explanation = r.get("explanation") or {
        k: " → ".join(tiles[i][k] for i in solution) for k in ("en","ps")}
    for field in [r["prompt"], r["hint"], explanation, *tiles]:
        require(set(field) == {"en","ps"} and all(isinstance(v,str) and v.strip()
                                                  for v in field.values()), r["id"])
    return dict(id=r["id"], prompt=r["prompt"], tiles=tiles, take=len(picks),
                solution=solution, hint=r["hint"], explain=explanation)


def build(dest, root):
    require(dest.parent == LOCAL and dest.name.startswith("h1-") and not any(dest.iterdir()), "output")
    meta = pinned(root.parents[2]/"docs/grade-1-stream-b-source-map.json", MAP)
    lessons = pinned(root/"lessons.json", LESSONS)
    games = pinned(root/"practice.json", PRACTICE)
    require(meta["release"] == "held" and meta["signature"] == "unsigned", "scope")
    cross = json.loads((DOC/"grade1-lesson-crosswalk.json").read_text())
    holds = {(u["course"],u["unit"]):u for u in json.loads((DOC/"grade1-h1-evidence.json").read_text())}
    prior = {(u["course"],u["unit"],l["id"]):l["hashes"] for u in cross for l in u["lessons"]}
    pages, activities, audit = {}, {}, []
    for r, info in zip(lessons, meta["lessons"], strict=True):
        key = r["course"], r["unit"]
        before = prior.pop((*key,r["id"]))
        hashes = {k:hashlib.sha256(v.encode()).hexdigest() for k,v in r["body"].items()}
        require({k:v for k,v in r.items() if k not in ("body","label")} == info and
                hashes == info["hashes"] and list(hashes) == info["locales"] and
                set(before) <= set(hashes) <= {"en","ps","ur"}, key)
        held = {k for k in before if before[k] != hashes[k]}
        require(held == set(info["priorMismatch"]) <= {"ps"} and
                set(before)-held == set(info["priorMatches"]), key)
        body = {k:v for k,v in r["body"].items() if k not in held}
        label = {k:v for k,v in r["label"].items() if k in body}
        pages.setdefault(key, []).append(page(r["id"], label, body))
    require(not prior, "missing lessons")
    for r, info in zip(games, meta["practice"], strict=True):
        key = r["course"],r["unit"]
        a = r["practice"]
        require(key not in activities and key[0] != "g1-islamiyat" and
                info == dict(course=key[0],unit=key[1],id=a["id"],type=a["type"]) and
                a["id"] in holds[key]["activityIds"] and
                a["type"] in ("multiple-choice","sequencing","word-construction") and
                1 <= len(a["rounds"]) <= 7, key)
        activities[key] = [local_round(x) for x in a["rounds"]]
    books = {}
    inputs = json.loads(Path(__file__).with_name("h1-inputs.json").read_text())
    for name, digest in inputs.items():
        old = pinned(LOCAL/"projection-23"/(name+".json"),digest)
        books[name] = dict(mode="reader",course=name,title=old["title"],revision=3,units=[])
        for u in old["units"]:
            match = next(x for x in holds.values() if x["course"] == name and x["previous"] == u["id"])
            key = name,match["unit"]
            require(match["official"] == "held", key)
            items = pages.pop(key)
            rounds = activities.pop(key,[])
            books[name]["units"].append(dict(id=key[1],label=u["label"],pages=items,programs=[],practice=rounds))
            audit.append(dict(course=name,unit=key[1],pages=len(items),activityRounds=len(rounds),
                              admitted={p["id"]:p["hashes"] for p in items},
                              heldPashto=[p["id"] for p in items if "ps" not in p["body"]]))
    require(not pages and not activities and len(audit)==63 and
            sum(len(u["heldPashto"]) for u in audit)==12, "coverage")
    for name, book in books.items():
        (dest/(name+".json")).write_text(json.dumps(book,ensure_ascii=False))
    (dest/"audit.json").write_text(json.dumps(audit,indent=2)+"\n")


if __name__ == "__main__":
    build(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve())
