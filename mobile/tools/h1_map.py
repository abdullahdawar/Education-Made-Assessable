"""Compare the pinned H1 reader with safe curriculum IDs and language review hashes."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from h1 import LOCAL, PIN, ROOT, require

QUEUE = "841f17b62fb1ab1c4691714686f3e6e7d65a04fb2729ad320287a63a7032f4f3"


def links(subject, slug, ids, pages):
    # Follow the public migration and English paragraph splitting rules.
    if subject == "english":
        require(pages == ["intro", "text", "model"], slug)
        if slug == "english-01":
            return {"lesson-1": pages}
        return {"concept": pages[:1], "reading-and-example": pages[1:],
                "practice": [], "adult-observation": []}
    if subject == "mathematics":
        if slug == "counting":
            return {"lesson-1": ["counting"]}
        if slug == "number-names":
            return {f"lesson-{i}": [key+"-model"]
                    for i, key in enumerate(("names", "quick", "estimate"), 1)}
        return {f"lesson-{i+1}": [f"{i}-explain", f"{i}-example"] for i in range(len(ids))}
    if subject == "science" and slug == "science-01":
        # Positional candidates only. Both body hashes differ.
        return {"lesson-1": ["topic-1"], "lesson-2": ["topic-2"]}
    return {key: [key] for key in ids}


def source_hashes(queue):
    raw = queue.read_bytes()
    require(hashlib.sha256(raw).hexdigest() == QUEUE, "language metadata changed")
    hashes = {}
    for job in json.loads(raw):
        key = (job["subject"], job["unit"], job["section"])
        lang = job["language"]
        values = hashes.setdefault(key, {})
        require(values.setdefault(lang, job["source_hash"]) == job["source_hash"], key)
    require(len(hashes) == 166 and sum(map(len, hashes.values())) == 260, "queue")
    return hashes


def compare(directory, queue, log):
    require(directory.resolve().parent == LOCAL and directory.name.startswith("h1-"), "audit path")
    hashes = source_hashes(queue)
    inventory = json.loads(subprocess.check_output(
        ["git", "show", PIN + ":docs/grade-1-content-inventory.json"], cwd=ROOT))["subjects"]
    lines = log.read_text().splitlines()
    require("PASS" in lines and sum(x.startswith("PASS offline ") for x in lines) == 63, "pilot")
    audit = json.loads((directory/"audit.json").read_text())
    require(len(audit) == 63 and all(x["official"] == "held" for x in audit), "H1")
    result = []
    for subject, course in inventory.items():
        name = "g1-" + subject
        book = json.loads((directory/(name+".json")).read_text())
        require("PASS updated "+name in lines, name)
        for u, row in zip(book["units"], course["units"], strict=True):
            slug, ids = row["slug"], row["sections"]
            pages = {p["id"]: p for p in u["pages"]}
            require(slug == u["id"] and len(pages) == len(u["pages"]) and
                    set(u) == {"id","pages","label","programs"} and not u["programs"], slug)
            require(f"PASS offline {name} {slug} {len(pages)} 0" in lines, slug)
            mapping = links(subject, slug, ids, list(pages))
            require(list(mapping) == ids and sum(mapping.values(), []) == list(pages), slug)
            languages = ["en"] if subject == "english" else ["en","ps"]
            for lang in languages:
                require(f"PASS language {name} {slug} {lang} {len(pages)}" in lines, slug)
            for page in pages.values():
                require(set(page["body"]) == set(languages) and page["hashes"] == {
                    k: hashlib.sha256(v.encode()).hexdigest() for k,v in page["body"].items()}, slug)
            lessons = []
            for key, parts in mapping.items():
                targets = hashes.pop((subject, slug, key))
                exact = []
                if len(parts) == 1:
                    for lang, value in pages[parts[0]]["body"].items():
                        if slug == "counting":
                            value = value.replace("**", "")
                        if hashlib.sha256(value.encode()).hexdigest() == targets.get(lang):
                            exact.append(lang)
                lessons.append(dict(id=key, sections=parts, matched=exact))
            result.append(dict(course=name, unit=slug, tested=languages, lessons=lessons))
    require(not hashes and sum(len(l["sections"]) for u in result for l in u["lessons"]) == 188, "coverage")
    return dict(source=PIN, languageQueue=QUEUE, units=result)


if __name__ == "__main__":
    print(json.dumps(compare(*map(Path,sys.argv[1:])),ensure_ascii=False,indent=2))
