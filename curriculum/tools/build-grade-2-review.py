"""Prepare a private upper-primary review bundle with the existing EMA print engine."""
import argparse
import hashlib
import importlib.util
from pathlib import Path
import subprocess
import tempfile

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parents[1]
spec = importlib.util.spec_from_file_location("grade1_print", TOOLS / "build-grade-1-review.py")
printing = importlib.util.module_from_spec(spec)
spec.loader.exec_module(printing)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--grade", type=int, choices=range(2, 7), default=2)
    parser.add_argument("--output", type=Path, help="Alternate private bundle and resource directory")
    parser.add_argument("--subject", action="append", help="Build selected subjects into an alternate output")
    parser.add_argument("--playwright", type=Path, required=True)
    parser.add_argument("--chrome", type=Path, required=True)
    parser.add_argument("--preserve-generated", action="store_true", help="Keep unchanged PDFs already verified for this review.")
    parser.add_argument("--reprint", action="append", default=[], metavar="UNIT_SLUG",
                        help="Reprint an updated unit while preserving the other generated PDFs.")
    args = parser.parse_args()
    grade = args.grade
    output = args.output.resolve() if args.output else ROOT / f"output/local/grade{grade}-review"
    default_output = ROOT / f"output/local/grade{grade}-review"
    if args.subject and (not args.output or output == default_output.resolve()):
        parser.error("A subject-filtered build requires an alternate --output")
    output.mkdir(parents=True, exist_ok=True)
    jobs, units, queue = [], [], []
    for source in sorted((ROOT / f"curriculum/grade-{grade}-v2").glob("*.json")):
        if args.subject and source.stem not in args.subject:
            continue
        private = ROOT / f"output/local/grade{grade}-private" / source.name
        assessments = printing.load(private) if private.is_file() else {}
        exams_path = private.with_name(private.stem + "-examinations.json")
        exams = printing.load(exams_path) if exams_path.is_file() else None
        for authored in printing.load(source)["units"]:
            unit = {key: value for key, value in authored.items() if key not in ("homework", "illustration")}
            if unit["grade"] != grade:
                raise ValueError(f"Unexpected grade in {source.name}: {unit['grade']}")
            languages = {"english": ("en",), "urdu": ("ur",)}.get(unit["subject"], ("en", "ps"))
            printing.materialize(unit, authored, output, jobs, languages=languages)
            if unit["slug"] in assessments:
                unit["assessments"] = assessments[unit["slug"]]
            else:
                raise ValueError(f"Missing private assessments for {unit['slug']}")
            if exams and unit["position"] == 1:
                unit["examinations"] = exams
            units.append(unit)
            for topic in unit["lessons"]:
                for language, body in topic["body"].items():
                    status = {"en": "awaiting-generation", "ur": "experimental-voice-hold"}.get(language, "normalization-review")
                    if unit["subject"] == "islamiyat":
                        status = "qualified-recitation-hold" if language == "ar" else "religious-wording-review"
                    queue.append(dict(grade=grade, subject=unit["subject"], unit=unit["slug"], topic=topic["id"],
                                      language=language, sourceHash=hashlib.sha256(body.encode()).hexdigest(),
                                      status=status))
    if not units:
        raise ValueError(f"No authored units found for Grade {grade}")
    if findings := printing.collisions(units):
        raise ValueError(f"Duplicate Grade {grade} assessment prompts: {findings}")
    compact_note_targets = {
        output / resource["path"]
        for unit in units
        for resource in unit["resources"]
        if resource["kind"] == "notes"
        and (unit["subject"] == "english" or
             (unit["slug"] == "pakistan-map-flag" and resource.get("language") == "en"))
    }
    with tempfile.TemporaryDirectory() as scratch:
        files = []
        for target, markup in jobs:
            revised = any(target.parent.name == f"grade-{grade}-{slug}-review" for slug in args.reprint)
            if args.preserve_generated and target.is_file() and not revised:
                continue
            path = Path(scratch) / str(len(files))
            path = path.with_suffix(".html")
            markup = markup.replace('src="illustration.svg"', f'src="{(target.parent / "illustration.svg").as_uri()}"')
            print_style = "h2{break-after:avoid}"
            if target in compact_note_targets or '<blockquote lang="ar"' in markup:
                print_style += "img{max-height:34mm;margin:4mm auto}h2{margin-top:5mm}p{margin:0 0 3mm}"
            if '<blockquote lang="ar"' in markup:
                print_style += 'blockquote[lang="ar"]{break-inside:avoid;margin-block:3mm;line-height:1.7}'
            if target.parent.name == "grade-4-urdu-reading-lab-review" and target.name == "lecture-ur.pdf":
                # Start the poem on a fresh page so its four lines stay together.
                print_style += "h2:nth-of-type(2){break-before:page}"
            path.write_text(markup.replace("</style>", f"{print_style}</style>"), encoding="utf-8")
            files.append([str(path), str(target)])
        manifest = Path(scratch) / "jobs.json"
        printing.write(manifest, files)
        subprocess.run(["node", TOOLS / "print-grade-1-review.mjs", manifest,
                        args.playwright, args.chrome], check=True)
    printing.write(output / "import.json", {"units": units})
    printing.write(output / "narration-queue.json", queue)
    print(f"{len(units)} units · {len(jobs)} PDFs ({len(files)} rendered) · {len(queue)} narration candidates")


if __name__ == "__main__":
    main()
