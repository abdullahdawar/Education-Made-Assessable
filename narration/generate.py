"""Render canonical V2 lesson bodies using the external, offline Narration Lab."""
import argparse
import hashlib
import json
import re
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

POLICY = Path(__file__).resolve().parents[1] / "backend/cmd/api/narration-policy.json"
# Scheduling changes do not invalidate an unchanged waveform pipeline.
RENDER_REVISION = "44e97094545cdc2b0db4f1fa69dc5d7c5bfcab4574696b8cd30f9f8bf66b1970"


def digest(value):
    return hashlib.sha256(value if isinstance(value, bytes) else value.encode()).hexdigest()

def encode(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))

def sections(unit):
    for index, lesson in enumerate(unit.get("lessons") or [], 1):
        key = lesson.get("id") or f"lesson-{index}"
        if lesson.get("sections"):
            for part in lesson["sections"]:
                yield key + "/" + part["id"], part["body"]
        else:
            yield key, lesson["body"]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--lab", type=Path, required=True)
    parser.add_argument("--assets", type=Path, required=True)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--profiles", type=Path, default=Path(__file__).with_name("profiles.json"))
    parser.add_argument("--grade", type=int)
    parser.add_argument("--subject", action="append")
    parser.add_argument("--unit", action="append")
    parser.add_argument("--section", action="append")
    parser.add_argument("--language", choices=("en", "ps"))
    parser.add_argument("--narrator", action="append")
    parser.add_argument("--pashto-queue", type=Path, help="Source-matched Pashto review allowlist")
    parser.add_argument("--validate-only", action="store_true")
    parser.add_argument("--bitrate", type=int, choices=(48,64), default=64)
    args = parser.parse_args()
    if not args.validate_only and not any([args.grade,args.subject,args.unit,args.section,args.language,args.narrator]):
        parser.error("Select a scope before generating")
    sys.path.insert(0, str(args.lab.resolve() / "scripts"))
    from bilingual import load, save, speech_text
    from imageio_ffmpeg import get_ffmpeg_exe
    from narrate import KokoroProvider, fingerprint, render
    from pacing import resolve
    def validate(asset):
        subprocess.run([get_ffmpeg_exe(),"-nostdin","-v","error","-xerror","-i",str(asset),"-f","null","-"],check=True)
    if args.validate_only:
        for entry in load(args.manifest):
            asset=args.assets/entry["Path"]
            if fingerprint(asset)!=entry["AudioHash"]:
                raise ValueError(f"Hash mismatch: {asset}")
            validate(asset)
        return 0
    rejected = load(POLICY.with_name("rejected-narration.json"))
    providers = {"kokoro": KokoroProvider}
    pacing = args.lab / "configuration/pacing.json"
    dictionary = load(args.lab / "configuration/bilingual-pronunciation.json")
    profiles = load(args.profiles)
    if any(name in rejected["narrators"] or profile["provider"] in rejected["providers"]
           for name, profile in profiles.items()):
        parser.error("Requested profiles include a rejected narrator or provider")
    if ((args.language and args.language not in {profile["language"] for profile in profiles.values()})
            or any(name not in profiles for name in args.narrator or [])):
        parser.error("No approved generation profile exists for the requested narrator or language")
    policy = load(POLICY)
    try:
        from pashto_admission import index_queue
        pashto_queue = index_queue(load(args.pashto_queue), args.grade) if args.pashto_queue else {}
    except ValueError as error:
        parser.error(str(error))
    if args.language == "ps" and not pashto_queue:
        parser.error("Pashto generation requires an explicit grade and a source-matched review queue")
    existing = load(args.manifest) if args.manifest.exists() else []
    if any(row["Narrator"] in rejected["narrators"] or row["ModelVersion"] in rejected["modelVersions"]
           for row in existing):
        parser.error("Manifest includes rejected recordings. Reconcile it or use a fresh manifest.")
    def key(row):
        return tuple(row[k] for k in ("Grade","Subject","Unit","Section","Narrator"))
    records = {key(row):row for row in existing}
    models, metadata = {}, {}
    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    failures = 0
    for unit in load(args.bundle)["units"]:
        if unit["state"] != "published" or any(
            choices and value not in choices for value,choices in (
                (unit["grade"], [args.grade] if args.grade else None), (unit["subject"],args.subject), (unit["slug"],args.unit))):
            continue
        for section, body in sections(unit):
            if args.section and section not in args.section:
                continue
            for name, profile in profiles.items():
                language = profile["language"]
                if language not in policy.get(unit["subject"], ()) or language == "ar":
                    continue
                source = body.get(language,"")
                if not source.strip() or args.language and language!=args.language or args.narrator and name not in args.narrator:
                    continue
                label=f'{unit["grade"]}/{unit["subject"]}/{unit["slug"]}/{section}/{name}'
                try:
                    if not all(re.fullmatch(r"[a-z0-9][a-z0-9-]{0,63}", part) for part in label.split("/")):
                        raise ValueError("Invalid asset path component")
                    if profile["provider"] == "omnivoice":
                        admission = pashto_queue.get((unit["grade"], unit["subject"], unit["slug"], section))
                        if not admission or admission["SourceHash"] != digest(source):
                            continue
                        review = admission.get("ReviewOnly", False)
                        if review:
                            name = "omnivoice-pbu-review"
                        speech = admission.get("SpeechText", source)
                        if admission.get("SpeechHash", digest(source)) != digest(speech):
                            raise ValueError("Speech draft hash mismatch")
                        from omnivoice import OmniVoice, SETTINGS, WEIGHTS
                        settings = {**SETTINGS, "bitrate":args.bitrate, "segmentation":"sentence-v1",
                                    "frontend":fingerprint(Path(__file__).with_name("peshawari.py"))}
                        config_hash = digest(encode([profile,settings,WEIGHTS[1]]))
                        source_hash = digest(source)
                        rel = Path("audio")/f'grade-{unit["grade"]}'/unit["subject"]/unit["slug"]/section/language/name/digest(source_hash+config_hash+(digest(speech) if speech != source else ""))
                        entry = dict(Grade=unit["grade"],Subject=unit["subject"],Unit=unit["slug"],Section=section,
                                     Narrator=name,Label=profile["name"],Language=language,SourceHash=source_hash,
                                     ConfigHash=config_hash,ModelVersion=digest(encode(WEIGHTS)),DictionaryHash=settings["frontend"],
                                     Experimental=review,Settings={**settings, "speechHash": digest(speech), "nativeReview": "pending"} if review else settings,Path=(rel/f"{args.bitrate}.mp3").as_posix())
                        target = args.assets/entry["Path"]
                        previous = records.get(key(entry), {})
                        if previous.get("Path")==entry["Path"] and target.is_file() and previous["AudioHash"]==fingerprint(target):
                            print(f"cached {label}", flush=True)
                            continue
                        if "omnivoice" not in models:
                            models["omnivoice"] = OmniVoice(args.lab)
                        start = time.monotonic()
                        duration, count = models["omnivoice"].render(speech,target,get_ffmpeg_exe(),args.bitrate,
                                                                     args.manifest.parent/"segments")
                        entry.update(Duration=duration,AudioHash=fingerprint(target),Bytes=target.stat().st_size,
                                     GenerationSeconds=round(time.monotonic()-start,2),Segments=count,
                                     GeneratedAt=datetime.now(timezone.utc).isoformat(),QualityStatus="technical-pass")
                        records[key(entry)] = entry
                        save(args.manifest,list(records.values()))
                        print(f'{label}: {duration:.2f}s audio, {entry["GenerationSeconds"]:.2f}s elapsed', flush=True)
                        continue
                    engine = providers[profile["provider"]]
                    selector=profile["mode"] if profile["provider"]=="kokoro" else profile["id"]
                    provider_key=(profile["provider"],selector)
                    if provider_key not in metadata:
                        metadata[provider_key]=digest(encode([fingerprint(p) for p in engine.assets(selector)]))
                    model=metadata[provider_key]
                    lexicon=dictionary.get(language,{})
                    dictionary_hash=digest(encode(lexicon))
                    settings={"bitrate":args.bitrate,"pacing":load(pacing),"adapter":RENDER_REVISION,
                              "lab_code":[fingerprint(args.lab/"scripts"/filename) for filename in
                                          ("narrate.py","pacing.py","bilingual.py","hussain_pashto.py","pashto_linguistics.py")]}
                    config_hash=digest(encode([profile,model,dictionary_hash,settings]))
                    speed, pauses=resolve(pacing,unit["grade"],None,None,language=="en",{})
                    settings={**settings,"speed":speed}
                    source_hash=digest(source)
                    rel=Path("audio")/f'grade-{unit["grade"]}'/unit["subject"]/unit["slug"]/section/language/name/digest(source_hash+config_hash)
                    entry=dict(Grade=unit["grade"],Subject=unit["subject"],Unit=unit["slug"],Section=section,
                               Narrator=name,Label=profile["name"],Language=language,SourceHash=source_hash,
                               ConfigHash=config_hash,ModelVersion=model,DictionaryHash=dictionary_hash,
                               Experimental=profile["experimental"],Settings=settings,
                               Path=(rel/f"{args.bitrate}.mp3").as_posix())
                    target=args.assets/entry["Path"]
                    previous=records.get(key(entry), {})
                    if previous.get("Path")==entry["Path"] and target.exists() and previous["AudioHash"]==fingerprint(target):
                        print(f"cached {label}", flush=True)
                        continue
                    if provider_key not in models:
                        models[provider_key]=engine(selector)
                    spoken=speech_text(source,lexicon)
                    job={"text":spoken,"voice":profile["id"],"lang":"en-us" if language=="en" else language,"speed":speed,"pacing":pauses}
                    output=args.assets/rel
                    output.mkdir(parents=True,exist_ok=True)
                    m=render(models[provider_key],job,output,[args.bitrate],True,True)
                    validate(target)
                    entry.update(AudioHash=fingerprint(target),Duration=m["seconds"],
                                 GenerationSeconds=m["synthesis_seconds"],Bytes=target.stat().st_size)
                    records[key(entry)]=entry
                    save(args.manifest,list(records.values()))
                    print(f'{label}: {m["seconds"]:.1f}s audio, {m["synthesis_seconds"]:.1f}s generation, {target.stat().st_size} bytes',flush=True)
                except (ValueError,OSError,RuntimeError,subprocess.CalledProcessError,subprocess.TimeoutExpired) as exc:
                    failures+=1
                    print(f"failed {label}: {exc}",file=sys.stderr,flush=True)
    return bool(failures)

if __name__=="__main__":
    sys.exit(main())
