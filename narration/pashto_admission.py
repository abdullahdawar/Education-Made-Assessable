"""Build grade-aware, exact-source allowlists for private OmniVoice review."""
import argparse
import json
from pathlib import Path

from generate import digest, sections
from peshawari import prepare

SUBJECTS = {"mathematics", "science", "pakistan-studies", "computer-science"}
CITATION_HOLD = (2, "pakistan-studies", "repair-and-fairness", "model")


def index_queue(rows, grade):
    if grade not in range(1, 7):
        raise ValueError("Select a grade from 1 through 6 for Pashto admission")
    index = {}
    for row in rows:
        if row.get("Grade", 1) != grade:
            raise ValueError("Admission grade differs from the selected grade")
        if grade != 1 and (row.get("ReviewOnly") is not True or row["Subject"] not in SUBJECTS):
            raise ValueError("Later-grade Pashto requires a nonreligious review-only admission")
        key = (grade, row["Subject"], row["Unit"], row["Section"])
        if key == CITATION_HOLD:
            raise ValueError("Qualified religious citation review is required")
        if key in index:
            raise ValueError("Duplicate Pashto admission")
        index[key] = row
    return index


def plan(units, queue, grade, drafts):
    source_map = {(u["subject"], u["slug"], section): body["ps"]
                  for u in units if u["state"] == "published" and u["grade"] == grade
                  for section, body in sections(u) if body.get("ps")}
    draft_map = {(d["unit"], d["lesson"], d["sourceHash"]): d["speechDraft"] for d in drafts}
    admitted, held = [], []
    for job in queue:
        if job["grade"] != grade or job["language"] != "ps":
            continue
        key = (job["subject"], job["unit"], job["topic"])
        source = source_map.get(key, "")
        row = dict(Grade=grade, Subject=key[0], Unit=key[1], Section=key[2],
                   SourceHash=job["sourceHash"], ReviewOnly=True)
        try:
            if job["status"] != "normalization-review" or key[0] not in SUBJECTS:
                raise ValueError(job["status"])
            if not source or digest(source) != row["SourceHash"]:
                raise ValueError("stale classroom source")
            # This passage includes an exact religious citation requiring separate review.
            if (grade, *key) == CITATION_HOLD:
                raise ValueError("qualified religious citation review")
            speech = draft_map.get((*key[1:], row["SourceHash"]), source)
            prepare(speech)
            if speech != source:
                row.update(SpeechText=speech, SpeechHash=digest(speech))
            admitted.append(row)
        except ValueError as error:
            held.append({**row, "Reason": str(error)})
    index_queue(admitted, grade)
    return dict(admitted=admitted, held=held)


def classroom_snapshot(records, queue, grade):
    admitted = index_queue(queue, grade)
    result = []
    for row in records:
        key = tuple(row[k] for k in ("Grade", "Subject", "Unit", "Section"))
        job = admitted.get(key)
        if not job or row["SourceHash"] != job["SourceHash"]:
            continue
        if row["Settings"].get("speechHash") != job.get("SpeechHash", job["SourceHash"]):
            continue
        if row["Experimental"] is not True or row["Narrator"] != "omnivoice-pbu-review":
            raise ValueError("Expected isolated review-only narration")
        current = dict(row)
        review = {k: current.pop(k) for k in ("GeneratedAt", "Segments", "QualityStatus") if k in current}
        current["Settings"] = {**row["Settings"], "review": review}
        result.append(current)
    return result


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--grade", required=True, type=int, choices=range(1, 7))
    parser.add_argument("--review", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--drafts", type=Path)
    args = parser.parse_args()
    result = plan(load(args.review / "import.json")["units"],
                  load(args.review / "narration-queue.json"), args.grade,
                  load(args.drafts) if args.drafts else [])
    args.output.mkdir(parents=True, exist_ok=True)
    for key, rows in result.items():
        target = args.output / f"{key}.json"
        temp = target.with_suffix(".tmp")
        temp.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        temp.replace(target)
    print(f'{len(result["admitted"])} admitted, {len(result["held"])} held')


if __name__ == "__main__":
    main()
