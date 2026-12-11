"""Inspect existing local Grade 1 audio and make a private Lab review inventory."""
from concurrent.futures import ThreadPoolExecutor
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import tempfile
import wave

import numpy as np


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def digest(data):
    return sha256(data).hexdigest()


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("platform", type=Path)
args = parser.parse_args()
platform = args.platform.resolve()
lab = Path(__file__).resolve().parents[1]
local = platform / "output/local"
work = local / "grade1-omnivoice"
assets = local / "grade1-review"
report = lab / "reports/classroom-library-verification"
report.mkdir(exist_ok=True)
link = report / "audio"
if not link.exists():
    link.symlink_to(assets / "audio", target_is_directory=True)
assert link.resolve() == assets / "audio"
tracks = read(work / "tracks.json")
inventory = read(work / "normalization-inventory.json")
eligible = {(a["subject"], a["unit"], a["section"]) for a in inventory}
pashto = {(t["Subject"], t["Unit"], t["Section"]) for t in tracks if t["Language"] == "ps"}
assert len(eligible) == 94 and len(pashto) == 79 and pashto <= eligible
socket = (local / "dev-profiles/grade1-omnivoice-review/running/socket").read_text().strip()
mysql = ["/usr/local/mysql/bin/mysql", "--no-defaults", "--socket=" + socket,
         "-uroot", "-NBr", "ema_platform_v2_dev", "-e"]


def rows_for(query):
    return [json.loads(row) for row in subprocess.check_output(mysql+[query], text=True).splitlines()]


sources = {}
for unit in rows_for("""
SELECT JSON_OBJECT('subject',c.subject,'slug',u.slug,'lessons',JSON_EXTRACT(u.payload,'$.lessons'))
FROM v2_units u JOIN v2_courses c ON u.course_id=c.id WHERE c.grade=1 AND u.state='published'
"""):
    for i, lesson in enumerate(unit["lessons"], 1):
        key = lesson.get("id", f"lesson-{i}")
        for section in lesson.get("sections", [lesson]):
            section_id = key if section is lesson else key + "/" + section["id"]
            for lang, body in section["body"].items():
                sources[unit["subject"], unit["slug"], section_id, lang] = body
query = """
SELECT JSON_OBJECT('subject',c.subject,'unit',u.slug,'unitId',u.id,'id',a.id,
 'topic',a.section_id,'narrator',a.narrator_id,'lang',n.language,'path',a.path,
 'source',a.source_hash,'audio',a.audio_hash,'config',a.config_hash,'model',a.model_version,
 'dictionary',a.dictionary_hash,'status',a.status)
FROM v2_narration a JOIN v2_units u ON a.unit_id=u.id
JOIN v2_courses c ON u.course_id=c.id JOIN v2_narrators n ON a.narrator_id=n.id
WHERE c.grade=1
"""
rows = rows_for(query)
registered = {r["path"]: r for r in rows}
hashes = Counter(t["AudioHash"] for t in tracks)
legacy = read(lab / "configuration/grade1-omnivoice-review.json")
legacy = legacy if isinstance(legacy, list) else legacy.get("clips", [])
legacy_audio = {(t["subject"], t["unit"], t["section"]): t["audio"] for t in legacy}


def inspect(track):
    key = (track["Subject"], track["Unit"], track["Section"], track["Language"])
    source = sources.get(key, "")
    path = assets / track["Path"]
    r = registered.get(track["Path"])
    defects = []
    data = path.read_bytes() if path.is_file() else b""
    if not data:
        defects.append("missing file")
    if data and (digest(data) != track["AudioHash"] or len(data) != track["Bytes"]):
        defects.append("hash or size mismatch")
    match = bool(source) and digest(source.encode()) == track["SourceHash"]
    if not match:
        defects.append("stale source" if source else "source unavailable")
    registered_match = r and all(r[field] == value for field, value in dict(
        subject=key[0],unit=key[1],topic=key[2],lang=key[3],narrator=track["Narrator"],
        source=track["SourceHash"],audio=track["AudioHash"],config=track["ConfigHash"],
        model=track["ModelVersion"],dictionary=track["DictionaryHash"]).items())
    if not registered_match:
        defects.append("missing or divergent database registration")
    if hashes[track["AudioHash"]] > 1:
        defects.append("identical audio bytes also registered elsewhere")
    seconds = None
    peak = clipped = edge_start = edge_end = gap = None
    if data:
        try:
            info = subprocess.check_output(["/usr/bin/afinfo",str(path)], text=True)
            if "mp3" not in info.lower() and "mpeg" not in info.lower():
                defects.append("unexpected format")
            with tempfile.TemporaryDirectory() as temp:
                pcm = Path(temp) / "decode.wav"
                subprocess.run(["/usr/bin/afconvert", "-f", "WAVE", "-d", "LEI16", str(path), str(pcm)],
                               check=True, capture_output=True)
                with wave.open(str(pcm), "rb") as sound:
                    rate = sound.getframerate()
                    channels = sound.getnchannels()
                    samples = np.frombuffer(sound.readframes(sound.getnframes()), dtype="<i2").astype(np.float32)/32768
                seconds = len(samples) / (rate * channels)
                if abs(seconds-track["Duration"]) > 0.15:
                    defects.append("duration differs from manifest")
                peak = float(np.max(np.abs(samples), initial=0))
                clipped = float(np.mean(np.abs(samples) >= 0.999))
                if clipped > 0.001:
                    defects.append("clipping screen")
                frames = rate * channels // 10
                frames = max(1, frames)
                windows = np.max(np.abs(samples[:len(samples)//frames*frames].reshape(-1,frames)), axis=1, initial=0)
                audible = np.flatnonzero(windows > 0.006)
                if len(audible):
                    edge_start, edge_end = audible[0]/10, (len(windows)-audible[-1]-1)/10
                    gap = float(np.max(np.diff(audible), initial=1)-1)/10
                    if max(edge_start, edge_end) > 2 or gap > 3:
                        defects.append("long-silence candidate")
                else:
                    defects.append("no audible window")
        except (subprocess.SubprocessError, wave.Error, ValueError):
            defects.append("decode failed")
    return dict(subject=key[0],unit=key[1],topic=key[2],lang=key[3],narrator=track["Narrator"],
                source=source,sourceMatch=match,legacyAudio=legacy_audio.get(key[:3]) if key[3] == "ps" else None,native="pending review",repair="review requested" if defects else "none",
                url=track["Path"] if data else "",duration=seconds,bytes=len(data),
                peak=peak,clipped=clipped,leadingSilence=edge_start,trailingSilence=edge_end,maxInternalGap=gap,
                settings=track["Settings"],model=track["ModelVersion"],config=track["ConfigHash"],
                registration=r,registrationMatch=bool(registered_match),defects=defects)
with ThreadPoolExecutor(max_workers=4) as pool:
    found = list(pool.map(inspect, tracks))
held = [dict(subject=s,unit=u,topic=t) for s,u,t in sorted(eligible - pashto)]
summary = dict(tracks=len(found),decoded=sum(r["duration"] is not None for r in found),
               sourceMatches=sum(r["sourceMatch"] for r in found),registered=sum(r["registrationMatch"] for r in found),
               seconds=round(sum(r["duration"] or 0 for r in found),2),bytes=sum(r["bytes"] for r in found),
               groups=dict(Counter(r["narrator"] for r in found)),flags=dict(Counter(x for r in found for x in r["defects"])),
               held=len(held), activeDatabaseRows=len(rows), unlistedDatabaseRows=len(set(registered) - {t["Path"] for t in tracks}))
doc = dict(summary=summary,recordings=found,held=held)
(report / "inventory.json").write_text(json.dumps(doc,ensure_ascii=False,indent=2)+"\n")
print(json.dumps(summary,indent=2))
