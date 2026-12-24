#!/usr/bin/env python3
"""Recover source-matched, locally eligible narration into a private classroom."""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
import math
from pathlib import Path, PurePosixPath
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
POLICY = ROOT / "backend/cmd/api"
VOICES = {"en": {"bella", "adam"}, "ps": {"omnivoice-pbu", "omnivoice-pbu-review"},
          "ur": {"urdu-aegis", "urdu-fasih"}}
DIGEST = re.compile(r"[0-9a-f]{64}")


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def digest(data):
    return hashlib.sha256(data).hexdigest()


def source_index(bundle):
    for unit in bundle["units"]:
        if unit["state"] != "published":
            continue
        for i, lesson in enumerate(unit["lessons"], 1):
            key = lesson.get("id") or f"lesson-{i}"
            sections = [(key + "/" + s["id"], s["body"]) for s in lesson.get("sections", [])]
            for section, body in sections or [(key, lesson["body"])]:
                for language, text in body.items():
                    if text.strip():
                        yield (unit["grade"], unit["subject"], unit["slug"], section, language), digest(text.encode())


def write_json(path, value):
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(value, ensure_ascii=False) + "\n", encoding="utf-8")
    temp.replace(path)


def recover(assets, config):
    allowed = read(POLICY / "narration-policy.json")
    rejected = read(POLICY / "rejected-narration.json")
    sources = dict(source_index(read(assets / "import.json")))
    states = Counter()
    selected = {}
    admission_holds = {}
    candidates = defaultdict(list)
    for item in config:
        manifest = Path(item["manifest"])
        source_root = Path(item["assets"]).resolve()
        if not manifest.is_file():
            states["manifest-pending"] += 1
            continue
        admission_path = item.get("pashtoAdmission")
        admitted = {}
        if admission_path and Path(admission_path).is_file():
            admitted = {(e["Grade"], e["Subject"], e["Unit"], e["Section"]): e
                        for e in read(Path(admission_path))}
        if admission_path:
            held_path = Path(admission_path).with_name("held.json")
            if held_path.is_file():
                for item_hold in read(held_path):
                    hold_key = tuple(item_hold[field] for field in ("Grade", "Subject", "Unit", "Section")) + ("ps",)
                    if sources.get(hold_key) == item_hold.get("SourceHash"):
                        admission_holds[hold_key] = item_hold["Reason"]
        for row in read(manifest):
            try:
                key = tuple(row[k] for k in ("Grade", "Subject", "Unit", "Section", "Language"))
                grade, subject, _, _, language = key
                voice = row["Narrator"]
                if (voice not in VOICES.get(language, set()) or voice in rejected["narrators"]
                    or row["ModelVersion"] in rejected["modelVersions"]
                    or (subject == "islamiyat" and not (grade == 1 and ((language == "ps" and item.get("grade1ApprovedPashto")) or (language == "en" and item.get("grade1PreviouslyRegisteredEnglish")))))
                    or language not in allowed.get(subject, [])
                    or (language == "ur" and not row["Experimental"])
                    or (voice == "omnivoice-pbu-review" and not row["Experimental"])):
                    states["held-or-nonclassroom"] += 1
                    continue
                if language == "ps":
                    if grade == 1:
                        if not item.get("grade1ApprovedPashto"):
                            states["held-or-nonclassroom"] += 1
                            continue
                    elif not item.get("pashtoAdmission"):
                        states["held-or-nonclassroom"] += 1
                        continue
                    else:
                        admission = admitted.get(key[:4])
                        if (not admission or admission["SourceHash"] != row["SourceHash"]
                            or row["Settings"].get("speechHash") != admission.get("SpeechHash", admission["SourceHash"])):
                            states["admission-mismatch"] += 1
                            continue
                if sources.get(key) != row["SourceHash"]:
                    states["stale-or-unmapped"] += 1
                    continue
                identity = (*key, voice)
                path = row["Path"]
                rel = PurePosixPath(path)
                file = (source_root / rel).resolve()
                if (rel.parts[:1] != ("audio",) or str(rel) != path or rel.suffix != ".mp3"
                    or ".." in rel.parts or "\\" in path or not file.is_relative_to(source_root)):
                    raise ValueError("invalid audio path")
                for field in ("SourceHash", "ConfigHash", "ModelVersion", "DictionaryHash", "AudioHash"):
                    if not DIGEST.fullmatch(row[field]):
                        raise ValueError("invalid hash")
                if not math.isfinite(row["Duration"]) or not 0 < row["Duration"] <= 86400:
                    raise ValueError("invalid duration")
                data = file.read_bytes()
                if (not 32 <= len(data) <= 32 * 1024 * 1024
                    or not (data[:3] == b"ID3" or data[0] == 255 and data[1] & 224 == 224)
                    or digest(data) != row["AudioHash"]):
                    raise ValueError("bad audio hash or format")
                candidates[identity].append((row, file))
                if identity not in selected:
                    selected[identity] = (row, file)
                else:
                    states["alternate-or-duplicate"] += 1
            except (KeyError, OSError, ValueError, TypeError, IndexError):
                states["invalid-or-unavailable"] += 1

    output = []
    inventory = []
    for key, (row, original) in sorted(selected.items()):
        voice = row["Narrator"]
        # A backend narrator ID has exactly one configuration and review class.
        # Keep IDs stable as workers produce audio from different configurations.
        revision = row["ConfigHash"][:16]
        narrator = f'{voice}-{revision}-{"review" if row["Experimental"] else "recorded"}'
        path = Path("audio") / "unified" / row["AudioHash"][:2] / (row["AudioHash"] + ".mp3")
        target = assets / path
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists() or digest(target.read_bytes()) != row["AudioHash"]:
            temp = target.with_suffix(".tmp")
            shutil.copyfile(original, temp)
            temp.replace(target)
        entry = {field: row[field] for field in ("Grade", "Subject", "Unit", "Section", "Label", "Language",
                  "SourceHash", "ConfigHash", "ModelVersion", "DictionaryHash", "Experimental", "Settings", "AudioHash", "Duration")}
        entry.update(Path=path.as_posix(), Narrator=narrator)
        output.append(entry)
        inventory.append(dict(grade=key[0], subject=key[1], unit=key[2], lesson=key[3], language=key[4],
            voice=voice, narrator=narrator, sourceHash=row["SourceHash"], audioHash=row["AudioHash"],
            original=str(original), path=path.as_posix(), distribution="private-review",
            experimental=row["Experimental"], otherValidCandidates=len(candidates[key])-1))
    def gap_status(key):
        grade, subject, _, _, language = key
        if subject == "islamiyat" or language in {"ar", "ur"}:
            return "held", "religious wording, recitation or Urdu review"
        if language not in allowed.get(subject, []):
            return "outside-language-policy", "written presentation has no narration lane"
        if key in admission_holds:
            return "held", admission_holds[key]
        if grade == 1 and language == "en":
            return "held", "outside the completed Grade 1 eligibility-filtered English set"
        return "no-source-matched-track", "eligible work still requires reconciliation"

    missing = []
    english_voice_gaps = []
    for key, source_hash in sorted(sources.items()):
        grade, subject, unit, lesson, language = key
        available = {voice for voice in VOICES.get(language, []) if (*key, voice) in selected}
        row = dict(grade=grade, subject=subject, unit=unit, lesson=lesson, language=language, sourceHash=source_hash)
        status, reason = gap_status(key)
        if not available:
            missing.append(dict(row, status=status, reason=reason))
        if language == "en" and subject != "islamiyat" and language in allowed.get(subject, []):
            for voice in sorted(VOICES["en"] - available):
                english_voice_gaps.append(dict(row, voice=voice, status=status, reason=reason))
    write_json(assets / "narration-manifest.json", output)
    write_json(assets / "narration-inventory.json", dict(tracks=inventory, missing=missing, englishVoiceGaps=english_voice_gaps, scan=dict(states)))
    print(json.dumps(dict(tracks=len(output), missing=len(missing), scan=dict(states)), sort_keys=True))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("assets", type=Path)
    args = parser.parse_args()
    recover(args.assets.resolve(), read(args.assets / "narration-inputs.json"))
