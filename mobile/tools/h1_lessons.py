"""Private, partial, source-matched lesson fixture. Never read classroom imports."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from convert import page
from h1 import PIN, ROOT, main, require
from h1_map import source_hashes, links


def read(path):
    return json.loads(subprocess.check_output(["git", "show", PIN+":"+path], cwd=ROOT))


def identity(row):
    return row["subject"], row["unit"], row["section"]


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()


def build(dest, assets, queue):
    main(dest, assets)
    targets = source_hashes(queue)
    inventory = read("docs/grade-1-content-inventory.json")["subjects"]
    audit = {identity(r): r for r in read("docs/peshawari-pashto-grade1-audit.json")}
    require(set(audit) == set(targets), "audit")
    current = {}
    for row in json.loads((assets/"narration-manifest.json").read_text()):
        if row["Grade"] != 1 or row["Language"] not in ("en", "ps"):
            continue
        key = row["Subject"], row["Unit"], row["Section"]
        lang = row["Language"]
        value = row["SourceHash"]
        require(current.setdefault((key,lang), value) == value, key)
        if lang == "en":
            require(targets[key]["en"] == value, key)
    replacements = {}
    for filename in ("science-plain-language", "mathematics-plain-language",
                     "pakistan-plain-language", "islamiyat-plain-language", "normalization-review"):
        for r in read("curriculum/grade-1-v2/peshawari/"+filename+".json"):
            key = identity(r)
            if r.get("pashto") and not r.get("narrationHold") and digest(r["pashto"]) == current.get((key,"ps")):
                replacements[key] = r["pashto"]
    require(len(replacements) == 69, "Pashto source drift")
    examples = {identity(r): r for r in read("docs/peshawari-pashto-review-passages.json")}
    ledger, rows = [], []
    for subject, course in inventory.items():
        name = "g1-" + subject
        file = dest/(name+".json")
        book = json.loads(file.read_text())
        units = []
        for u, row in zip(book["units"], course["units"], strict=True):
            slug = u["id"]
            require(slug == row["slug"], slug)
            old = {p["id"]:p for p in u["pages"]}
            mapping = links(subject, slug, row["sections"], list(old))
            require(list(mapping) == row["sections"] and sum(mapping.values(), []) == list(old), slug)
            pages, evidence = [], []
            for section, parts in mapping.items():
                key = subject, slug, section
                prior = old[parts[0]]["body"] if len(parts) == 1 else {}
                example = examples.get(key, {})
                bodies = {}
                for en in (prior.get("en"), example.get("english")):
                    if en and digest(en) == targets[key].get("en"):
                        bodies["en"] = en
                ps_hash = current.get((key,"ps"), audit[key]["sourceHash"])
                for ps in (prior.get("ps"), example.get("existingPashto"), replacements.get(key)):
                    if ps and digest(ps) == ps_hash:
                        bodies["ps"] = ps
                entry = dict(id=section, prior=parts, hashes={})
                if bodies:
                    label = {"en":audit[key]["title"]}
                    if section in old:
                        label = old[section]["label"]
                    p = page(section, label, bodies)
                    pages.append(p)
                    entry["hashes"] = p["hashes"]
                evidence.append(entry)
            ledger.append(dict(course=name, unit=slug, lessons=evidence))
            if pages:
                units.append(dict(id=slug, label=u["label"], pages=pages, programs=[]))
                rows.append(dict(course=name,unit=slug,pages=len(pages)))
        require(units, name)
        file.write_text(json.dumps(dict(book, units=units),ensure_ascii=False))
    (dest/"audit.json").write_text(json.dumps(rows))
    expected = json.loads((ROOT/"docs/architecture/grade1-lesson-crosswalk.json").read_text())
    require(ledger == expected, "lesson admission changed")
    (dest/"ledger.json").write_text(json.dumps(ledger,indent=2)+"\n")


if __name__ == "__main__":
    build(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(), Path(os.environ["EMA_H1_QUEUE"]))
