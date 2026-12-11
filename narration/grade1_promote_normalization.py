"""Prepare the source-matched queue for staged units with verified replacement PDFs."""
from grade1_omnivoice_review import ASSETS, ROOT, WORK, load, save, sha
from generate import sections


def main():
    bundle = load(WORK / "import.json")
    editorial = WORK / "next/editorial-verified.json"
    staged = load(editorial if editorial.exists() else WORK / "next/import.json")
    by_unit = {(unit["subject"], unit["slug"]): unit for unit in staged["units"]}
    queue = load(WORK / "queue.json")
    present = {(item["Subject"], item["Unit"], item["Section"]) for item in queue}
    draft_path = ROOT / "curriculum/grade-1-v2/peshawari/normalization-review.json"
    paths = [draft_path, *sorted(draft_path.parent.glob("*-plain-language.json"))]
    drafts = {(r["subject"], r["unit"], r["section"]): r for path in paths
              for r in load(path) if "pashto" in r}
    for index, unit in enumerate(bundle["units"]):
        key = (unit["subject"], unit["slug"])
        revised = by_unit[key]
        current = dict(sections(unit))
        changed = [(section, body) for section, body in sections(revised)
                   if (*key, section) in drafts and (*key, section) not in present
                   and body["ps"] == drafts[*key, section]["pashto"]
                   and body["ps"] != current[section]["ps"]]
        if not changed:
            continue
        updated_notes = [r["path"] for r in revised["resources"]
                         if r["kind"] == "notes" and r.get("language") == "ps"
                         and r["path"].startswith("resources/grade1-omnivoice/")]
        if not updated_notes or not all((ASSETS / path).is_file() for path in updated_notes):
            raise ValueError(f"Missing revised PDF for {key}")
        for section, body in changed:
            identity = (*key, section)
            draft = drafts[identity]
            if sha(current[section]["ps"]) != draft["sourceHash"] or body["ps"] != draft["pashto"]:
                raise ValueError(f"Stale draft for {identity}")
            if not draft.get("narrationHold"):
                queue.append(dict(Subject=key[0], Unit=key[1], Section=section, SourceHash=sha(body["ps"])))
        bundle["units"][index] = revised
    save(WORK / "next/ready-import.json", bundle)
    save(WORK / "next/ready-queue.json", queue)


if __name__ == "__main__":
    main()
