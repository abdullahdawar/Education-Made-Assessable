"""Report public metadata separately from reference functionality and approval."""
import collections
import json
from pathlib import Path
import sys

from convert import G4, project, source, subjects


def reference_coverage(directory, units):
    pack = json.loads((directory / "course.json").read_text(encoding="utf-8"))
    reference = pack["units"]
    if pack["course"] != "g1-mathematics" or len(reference) != 13:
        raise ValueError("Expected the Grade 1 Mathematics reference")
    if [u["id"] for u in reference] != [u["id"] for u in units]:
        raise ValueError("Reference units differ from reading projection")
    if any(u.get("recordings") for u in reference):
        raise ValueError("Recording approval requires independent review")
    documents = [
        path for unit in reference for docs in unit["documents"].values()
        for path in docs.values()
    ]
    if len(set(documents)) != 52 or not all((directory / p).is_file() for p in documents):
        raise ValueError("Missing or repeated reference PDFs")
    return dict(
        status="reference-under-review",
        approvedRecordings=0,
        publicPracticeForms=sum(len(u["forms"]) for u in reference),
        orderedRounds=sum(len(u.get("rounds", [])) for u in reference),
        discoveryTasks=sum(len(u.get("tasks", [])) for u in reference),
        learnerPDFs=len(documents),
        illustrations=sum("illustration" in u for u in reference),
        unitCoverage=[
            dict(
                unit=u["id"],
                languages=list(u["documents"]),
                activities=len(u.get("tasks", u.get("rounds", []))),
                practiceForms=len(u["forms"]),
                teacherChecks=len(u.get("checks", [])),
                svg="illustration" in u,
            )
            for u in reference
        ],
    )


def inventory(directory):
    rows = []
    activities = collections.Counter()
    for grade in range(1, 7):
        for subject in subjects[:6 if grade < 4 else 7]:
            course = f"g{grade}-{subject}"
            row = dict(course=course, status="unavailable", accepted=False)
            rows.append(row)
            if grade > 4:
                continue
            units = project(grade, subject)["units"]
            metadata = json.loads(source(f"grade-{grade}-v2/{subject}.json", grade))
            counts = collections.Counter(
                a.get("component") or a["type"]
                for unit in metadata["units"] for a in unit.get("activities", [])
            )
            activities.update(counts)
            pages = [page for u in units for page in u["pages"]]
            row.update(
                status="reading-candidate", units=len(units), sections=len(pages),
                translatedSections={
                    lang: sum(lang in p["body"] for p in pages)
                    for lang in ("en", "ps", "ur")
                },
                v2Activities=counts,
                source=G4 if grade == 4 else "363caf769024823473f92036cac28c7a1e324c29",
            )
            if course == "g1-mathematics":
                row.update(reference_coverage(directory, units))
    return {"courses": rows, "v2Activities": activities}


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Use coverage.py <reading revision> <private reference directory>")
    print(json.dumps(inventory(Path(sys.argv[2])), ensure_ascii=False, indent=2))
