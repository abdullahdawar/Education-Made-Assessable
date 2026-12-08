"""Prepare the source-matched queue for staged units with verified replacement PDFs."""
from grade1_omnivoice_review import ROOT, WORK, load, save, sha
from generate import sections


def main():
    bundle = load(WORK / "import.json")
    staged = load(WORK / "next/import.json")
    by_unit = {(unit["subject"], unit["slug"]): unit for unit in staged["units"]}
    queue = load(WORK / "queue.json")
    present = {(item["Subject"], item["Unit"], item["Section"]) for item in queue}
    draft_path = ROOT / "curriculum/grade-1-v2/peshawari/normalization-review.json"
    drafts = {(r["subject"], r["unit"], r["section"]): r for r in load(draft_path) if "pashto" in r}
    for index, unit in enumerate(bundle["units"]):
        key = (unit["subject"], unit["slug"])
        if key not in {("science", "science-06"), ("pakistan-studies", "pakistan-and-flag")}:
            continue
        revised = by_unit[key]
        updated_notes = [r["path"] for r in revised["resources"]
                         if r["id"] == "review-notes-ps" and r["path"].startswith("resources/grade1-omnivoice/")]
        if not updated_notes:
            raise ValueError(f"Missing revised PDF for {key}")
        current = dict(sections(unit))
        for section, body in sections(revised):
            identity = (*key, section)
            if identity not in drafts or identity in present:
                continue
            draft = drafts[identity]
            if sha(current[section]["ps"]) != draft["sourceHash"] or body["ps"] != draft["pashto"]:
                raise ValueError(f"Stale draft for {identity}")
            queue.append(dict(Subject=key[0], Unit=key[1], Section=section, SourceHash=sha(body["ps"])))
        bundle["units"][index] = revised
    save(WORK / "next/ready-import.json", bundle)
    save(WORK / "next/ready-queue.json", queue)


if __name__ == "__main__":
    main()
