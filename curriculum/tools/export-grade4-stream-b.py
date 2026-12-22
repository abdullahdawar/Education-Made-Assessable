"""Export accepted Grade 4 curriculum and public-safe revision metadata."""
import argparse
import csv
import importlib.util
import json
from collections import defaultdict
from pathlib import Path

audit_path = Path(__file__).with_name("audit-grade4-offline-resources.py")
spec = importlib.util.spec_from_file_location("grade4_offline_audit", audit_path)
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


def read_metadata(path, name):
    grouped = defaultdict(list)
    with path.open(encoding="utf-8", newline="") as source:
        rows = csv.reader(source, delimiter="\t")
        for course, unit, *fields in rows:
            grouped[course, unit].append(dict(zip(name, fields, strict=True)))
    return grouped


def export(bundle, acceptance, versions, tracks):
    verified = {(unit["course"], unit["unit"]): unit for unit in audit.inventory(bundle)["units"]}
    source = json.loads((bundle / "import.json").read_text())["units"]
    courses = {}
    for unit in source:
        subject, slug = unit["subject"], unit["slug"]
        evidence = acceptance["subjects"][subject]
        if not evidence["technicallyAccepted"]:
            continue
        course = courses.setdefault(subject, dict(id=f"grade-4/{subject}", subject=subject,
                                                  technicalAcceptance="passed",
                                                  curriculumAlignment=evidence.get("curriculumAlignment", "see-coverage-matrix"),
                                                  educatorApproval="pending",
                                                  distributionApproval="pending", units=[]))
        checked = verified[subject, slug]
        revisions = versions[subject, slug]
        expected = {1, 2, 3} | ({4, 5} if unit["position"] == 1 else set())
        if {int(row["slot"]) for row in revisions} != expected or len(revisions) != len(expected):
            raise ValueError(f"Missing or duplicate assessment revision for {subject}/{slug}")
        lesson_sources = {row["id"]: row["sources"] for row in checked["lessons"]}
        ready_tracks = [row for row in tracks[subject, slug]
                        if lesson_sources.get(row["lessonId"], {}).get(row["language"]) == row["sourceHash"]]
        for row in ready_tracks:
            row["durationSeconds"] = float(row["durationSeconds"])
            row["distributionApproval"] = "pending"
            row["nativeListeningApproval"] = "pending"
        course["units"].append(dict(
            id=f"grade-4/{subject}/{slug}", slug=slug, position=unit["position"],
            languages=sorted({lang for lesson in lesson_sources.values() for lang in lesson}),
            contentVersion=checked["contentVersion"], objectives=unit["objectives"],
            lessons=checked["lessons"], resources=checked["resources"],
            activities=unit["activities"],
            assessmentVersions=[dict(slot=int(row["slot"]), version=int(row["version"]), state=row["state"])
                                for row in revisions],
            narration=dict(sources=checked["lessons"], registeredTracks=ready_tracks),
        ))
    if len(courses) != acceptance["technicallyAcceptedCourses"]:
        raise ValueError("The QA bundle does not contain every technically accepted course")
    return dict(schemaVersion=1, grade=4, courses=list(courses.values()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--acceptance", type=Path, required=True)
    parser.add_argument("--assessment-versions", type=Path, required=True)
    parser.add_argument("--tracks", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    versions = read_metadata(args.assessment_versions, ("slot", "version", "state"))
    tracks = read_metadata(args.tracks, ("lessonId", "narratorId", "language", "sourceHash",
                                        "audioHash", "durationSeconds", "registrationStatus"))
    result = export(args.bundle.resolve(), json.loads(args.acceptance.read_text()), versions, tracks)
    args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"{len(result['courses'])} accepted course inventories exported")


if __name__ == "__main__":
    main()
