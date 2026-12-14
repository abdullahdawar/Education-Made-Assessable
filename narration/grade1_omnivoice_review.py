"""Reconcile the private Grade 1 classroom and Lab review manifests."""
import argparse
import hashlib
import json
from pathlib import Path
import tempfile

from generate import sections

ROOT = Path(__file__).resolve().parents[1]
LOCAL = ROOT / "output/local"
WORK = LOCAL / "grade1-omnivoice"
ASSETS = LOCAL / "grade1-review"
LAB = ROOT.parents[1] / "Narration-Lab"
SUBJECTS = ("mathematics", "science", "pakistan-studies", "islamiyat")


def load(path):
    return json.loads(path.read_text())


def save(path, value):
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False, encoding="utf-8") as output:
        json.dump(value, output, ensure_ascii=False, indent=2)
        output.write("\n")
    Path(output.name).replace(path)


def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()


def initialize_queues(eligible):
    # Start with the ten passages already prepared for the owner’s plain-language review.
    samples = load(ROOT / "docs/peshawari-vocabulary-samples.json")
    keys = sorted({(r["subject"], r["unit"], r["section"]) for r in samples})
    smoke = {
        ("islamiyat", "prayer", "topic-1"),
        ("mathematics", "maths-05", "lesson-1"),
        ("pakistan-studies", "myself", "topic-1"),
        ("science", "science-02", "topic-1"),
    }
    for name in ("queue", "smoke"):
        path = WORK / f"{name}.json"
        if path.exists():
            raise FileExistsError(f"Preserve or archive the existing queue before rebuilding: {path}")
    for name, selection in (("queue", keys), ("smoke", sorted(smoke))):
        save(WORK / f"{name}.json", [
            dict(Subject=subject, Unit=unit, Section=section,
                 SourceHash=sha(eligible[subject, unit, section]["ps"]))
            for subject, unit, section in selection
        ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--initialize-queues", action="store_true")
    args = parser.parse_args()
    prior = load(LOCAL/"peshawari-pashto/import.json")["units"]
    original = {(u["subject"],u["slug"],section):body for u in prior for section,body in sections(u)}
    units = load(WORK/"import.json")["units"]
    eligible = {(u["subject"],u["slug"],section):body
                for u in units if u["subject"] in SUBJECTS and u["grade"] == 1 and u["state"] == "published"
                for section,body in sections(u) if body.get("ps")}
    if args.initialize_queues:
        initialize_queues(eligible)
    queue = {(r["Subject"],r["Unit"],r["Section"]):r for r in load(WORK/"queue.json")}
    ps = load(WORK/"ps-tracks.json") if (WORK/"ps-tracks.json").exists() else []
    current, previews = [], []
    counts = {subject:dict(eligible=0, queued=0, validated=0) for subject in SUBJECTS}
    for key in eligible:
        counts[key[0]]["eligible"] += 1
    for key in queue:
        assert sha(eligible[key]["ps"]) == queue[key]["SourceHash"], key
        counts[key[0]]["queued"] += 1
    preview_dir = LAB/"samples/grade1-omnivoice"
    preview_dir.mkdir(parents=True,exist_ok=True)
    for track in ps:
        key = (track["Subject"],track["Unit"],track["Section"])
        source = eligible.get(key,{}).get("ps","")
        if key not in queue or not source or sha(source) != track["SourceHash"]:
            raise ValueError(f"Stale or out-of-scope recording {key}")
        path = ASSETS/track["Path"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != track["AudioHash"]:
            raise ValueError(f"Invalid audio hash for {key}")
        review = {field:track.pop(field) for field in ("GeneratedAt","Segments","QualityStatus") if field in track}
        track["Settings"] = {**track["Settings"],"review":review}
        current.append(track)
        counts[key[0]]["validated"] += 1
        local = preview_dir/f'{key[1]}-{key[2].replace("/", "-")}-{track["AudioHash"][:12]}.mp3'
        if not local.is_symlink():
            local.symlink_to(path)
        previews.append(dict(subject=key[0],unit=key[1],section=key[2],previous=original[key]["ps"],
                             source=source, audio=local.relative_to(LAB).as_posix(), seconds=track["Duration"],
                             generationSeconds=track["GenerationSeconds"], bytes=track["Bytes"],
                             settings=track["Settings"], status="technical pass; human listening pending"))
    base = load(LOCAL/"peshawari-pashto/tracks.json")
    assert all(r["Language"] in ("en","ur") for r in base)
    save(WORK/"ps-import.json",current)
    save(WORK/"tracks.json",base+current)
    report = dict(subjects=counts, clips=previews)
    save(WORK/"progress.json",report)
    save(LAB/"configuration/grade1-omnivoice-review.json",report)
    print(json.dumps(counts,ensure_ascii=False))


if __name__ == "__main__":
    main()
