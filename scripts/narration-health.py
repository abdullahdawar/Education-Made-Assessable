#!/usr/bin/env python3
"""Read-only narration inventory and local endpoint check."""
import argparse
import collections
import hashlib
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path, PurePosixPath
p = argparse.ArgumentParser(description=__doc__)
p.add_argument("--assets", type=Path, required=True)
p.add_argument("--bundle", type=Path, required=True)
p.add_argument("--manifest", type=Path, action="append", required=True)
p.add_argument("--queue", type=Path)
p.add_argument("--api-base", help="Loopback API base, e.g. http://127.0.0.1:8175")
p.add_argument("--unit-id", type=int, action="append", default=[])
args = p.parse_args()
errors = []
counts = collections.Counter()
def digest(data):
    return hashlib.sha256(data).hexdigest()
def problem(message):
    errors.append(message)
def read_json(path):
    try:
        with path.open(encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError) as exc:
        problem(f"Cannot read {path}: {exc}")
        return None
root = args.assets.resolve()
if not root.is_dir():
    problem(f"Assets root is not a directory: {root}")
bundle = read_json(args.bundle)
sources = {}
if not isinstance(bundle, dict) or not isinstance(bundle.get("units"), list):
    problem("Bundle must contain a units array")
else:
    for unit in bundle["units"]:
        if unit.get("state") != "published":
            continue
        for index, lesson in enumerate(unit.get("lessons") or [], 1):
            key = lesson.get("id") or f"lesson-{index}"
            parts = lesson.get("sections")
            sections = [(key + "/" + part["id"], part["body"]) for part in parts] if parts else [(key, lesson.get("body", {}))]
            for section, body in sections:
                for lang, source in body.items():
                    sources[(unit["grade"], unit["subject"], unit["slug"], section, lang)] = digest(source.encode())
seen = set()
configs = collections.defaultdict(set)
for manifest in args.manifest:
    records = read_json(manifest)
    if not isinstance(records, list):
        problem(f"Manifest is not an array: {manifest}")
        continue
    for i, entry in enumerate(records):
        label = f"{manifest.name}[{i}]"
        try:
            grade, subject, unit, section, lang, voice = (entry[k] for k in ("Grade", "Subject", "Unit", "Section", "Language", "Narrator"))
            identity = (grade, subject, unit, section, lang, voice, entry["ConfigHash"], entry["SourceHash"])
            if identity in seen:
                raise ValueError("duplicate recording version")
            seen.add(identity)
            if not isinstance(grade, int) or not 1 <= grade <= 6 or not all(isinstance(x, str) and x for x in (subject, unit, section, lang, voice)):
                raise ValueError("invalid mapping")
            for field in ("SourceHash", "ConfigHash", "ModelVersion", "DictionaryHash", "AudioHash"):
                if not re.fullmatch(r"[0-9a-f]{64}", entry[field]):
                    raise ValueError(f"invalid {field}")
            if not isinstance(entry.get("Duration"), (int, float)) or not 0 < entry["Duration"] <= 86400:
                raise ValueError("invalid duration")
            configs[voice].add(entry["ConfigHash"])
            if sources.get((grade, subject, unit, section, lang)) != entry["SourceHash"]:
                raise ValueError("missing lesson or stale source hash")
            name = entry["Path"]
            rel = PurePosixPath(name)
            if not isinstance(name, str) or not name.startswith("audio/") or str(rel) != name or ".." in rel.parts or rel.suffix != ".mp3" or "\\" in name:
                raise ValueError("unsafe audio path")
            path = (root / name).resolve()
            if not path.is_relative_to(root):
                raise ValueError("audio path escapes assets root")
            data = path.read_bytes()
            if not 32 <= len(data) <= 32 * 1024 * 1024 or not (data.startswith(b"ID3") or (data[0] == 255 and data[1] & 224 == 224)):
                raise ValueError("invalid MP3 signature or size")
            if digest(data) != entry["AudioHash"]:
                raise ValueError("audio checksum mismatch")
            counts[(grade, subject, lang, voice)] += 1
        except (KeyError, TypeError, ValueError, OSError) as exc:
            problem(f"{label}: {exc}")
for voice, hashes in configs.items():
    if len(hashes) > 1:
        problem(f"{voice}: mixed configurations; separate or reconcile manifests before import")
print("Valid files by grade, subject, language, narrator:")
for key, count in sorted(counts.items()):
    print(*key, count, sep="\t")
if args.queue:
    queue = read_json(args.queue)
    if isinstance(queue, list):
        print("Queue status:", dict(collections.Counter(str(x.get("status", "unknown")) for x in queue if isinstance(x, dict))))
    else:
        problem("Queue is not an array")
if args.api_base:
    parsed = urllib.parse.urlsplit(args.api_base)
    if parsed.scheme != "http" or parsed.hostname not in ("localhost", "127.0.0.1", "::1") or parsed.username or parsed.password or parsed.path not in ("", "/") or parsed.query or parsed.fragment:
        problem("API base must be an http loopback origin without credentials or path")
    elif not args.unit_id:
        problem("Specify at least one --unit-id for endpoint checks")
    else:
        base = args.api_base.rstrip("/")
        for unit_id in args.unit_id:
            try:
                with urllib.request.urlopen(f"{base}/api/v2/units/{unit_id}/narration", timeout=5) as response:
                    tracks = json.load(response)
                if not isinstance(tracks, list):
                    raise ValueError("track response is not an array")
                print(f"Unit {unit_id}: {len(tracks)} visible tracks")
                for track in tracks:
                    url = track["url"]
                    if not url.startswith(f"/api/v2/units/{unit_id}/narration/") or not url.rsplit("/", 1)[-1].isdigit():
                        raise ValueError("invalid track URL")
                    req = urllib.request.Request(base + url, headers={"Range": "bytes=0-0"})
                    with urllib.request.urlopen(req, timeout=5) as audio:
                        if audio.status != 206 or audio.headers.get_content_type() != "audio/mpeg":
                            raise ValueError(f"bad range response for {url}")
                        audio.read(1)
            except (OSError, ValueError, KeyError, TypeError) as exc:
                problem(f"Unit {unit_id} endpoint: {exc}")
elif args.unit_id:
    problem("--unit-id requires --api-base")
for error in errors:
    print("ERROR:", error, file=sys.stderr)
print(f"Valid files: {sum(counts.values())}; errors: {len(errors)}")
sys.exit(1 if errors else 0)
