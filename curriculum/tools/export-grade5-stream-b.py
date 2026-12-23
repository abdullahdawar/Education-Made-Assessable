"""Export tested Grade 5 or 6 content and local registration metadata without private forms."""
import argparse
from collections import defaultdict
import json
from pathlib import Path


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def rows(path, width):
    for line in path.read_text(encoding="utf-8").splitlines():
        row = line.split("\t")
        if len(row) != width:
            raise ValueError("Unexpected registration metadata column count")
        yield row


def export(bundle, admissions, grade=5):
    result = read(bundle / "offline-inventory.json")
    if result["grade"] != grade:
        raise ValueError(f"Expected Grade {grade} offline inventory")
    authored = {(u["subject"], u["slug"]): u for u in read(bundle / "import.json")["units"]}
    versions = defaultdict(list)
    for subject, unit, slot, version, state in rows(bundle / "stream-assessment-versions.tsv", 5):
        versions[subject, unit].append(dict(slot=int(slot), version=int(version), state=state))
    tracks = defaultdict(list)
    for subject, unit, lesson, voice, lang, source, audio, duration, status in rows(
        bundle / "stream-tracks.tsv", 9
    ):
        tracks[subject, unit, lesson, lang, source].append(
            dict(narratorId=voice, audioHash=audio, durationSeconds=float(duration), registrationStatus=status)
        )
    queue = defaultdict(list)
    for row in read(bundle / "narration-queue.json"):
        queue[row["subject"], row["unit"]].append(row)
    passthrough = {
        (a["Subject"], a["Unit"], a["Section"], a["SourceHash"]): a.get("SpeechHash", a["SourceHash"])
        for a in read(admissions)
    }

    for unit in result["units"]:
        subject, slug = unit["course"], unit["unit"]
        source = authored.pop((subject, slug))
        assessment_versions = [v for v in versions[subject, slug] if v["slot"] in (1, 2, 3)]
        examination_versions = [v for v in versions[subject, slug] if v["slot"] in (4, 5)]
        expected_exams = {e["slot"] for e in source.get("examinations", [])}
        if {v["slot"] for v in examination_versions} != expected_exams:
            raise ValueError(f"Missing examination versions for {slug}")
        if {v["slot"] for v in assessment_versions} != {1, 2, 3}:
            raise ValueError(f"Missing assessment versions for {slug}")
        course = f"grade-{grade}/{subject}"
        lessons = {lesson["id"]: lesson["sources"] for lesson in unit["lessons"]}
        unit.update(
            id=f"{course}/{slug}", courseId=course, position=source["position"],
            objectives=source["objectives"], activities=source["activities"],
            languages=sorted({lang for sources in lessons.values() for lang in sources if lang != "ar"}),
            approval=dict(
                technical="isolated-classroom-tested", curriculum="implemented-scope",
                educator="pending", nativeLanguage="pending", distribution="pending",
                religious="pending" if subject == "islamiyat" else "not-applicable",
            ),
            assessmentVersions=assessment_versions, examinationVersions=examination_versions, narration=[],
        )
        for job in queue[subject, slug]:
            lesson, lang, source_hash = job["topic"], job["language"], job["sourceHash"]
            if lessons[lesson][lang] != source_hash:
                raise ValueError(f"Stale narration source in {slug}")
            row = dict(
                lessonId=lesson, language=lang, sourceHash=source_hash, status=job["status"],
                nativeListening="pending", distribution="pending",
            )
            speech_hash = passthrough.get((subject, slug, lesson, source_hash))
            if lang == "ps" and speech_hash:
                row.update(status="private-review-admitted", speechHash=speech_hash)
            matched = tracks.get((subject, slug, lesson, lang, source_hash))
            if matched:
                row.update(status="registered-private-review", registeredTracks=matched)
            unit["narration"].append(row)
    if authored:
        raise ValueError("Offline inventory is missing imported units")
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--admissions", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--grade", type=int, choices=(5, 6), default=5)
    args = parser.parse_args()
    inventory = export(args.bundle, args.admissions, args.grade)
    args.output.write_text(
        json.dumps(inventory, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8"
    )
