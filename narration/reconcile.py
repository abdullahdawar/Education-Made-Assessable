"""Reconcile a review bundle against the canonical subject narration policy."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import shutil

from generate import sections

POLICY = Path(__file__).resolve().parents[1] / "backend/cmd/api/narration-policy.json"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")


def hash_text(value):
    return hashlib.sha256(value.encode()).hexdigest()


def record_key(item):
    return item["Subject"],item["Unit"],item["Section"],item["Language"],item["Narrator"]


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("bundle",type=Path)
    cli.add_argument("assets",type=Path)
    cli.add_argument("output",type=Path)
    cli.add_argument("--manifest",type=Path,action="append",default=[])
    cli.add_argument("--previous-queue",type=Path)
    cli.add_argument("--urdu-lab",type=Path)
    args=cli.parse_args()
    policy=read(POLICY)
    rejected=read(POLICY.with_name("rejected-narration.json"))
    bundle=read(args.bundle)
    args.output.mkdir(parents=True,exist_ok=True)
    old=read(args.previous_queue) if args.previous_queue else []
    old={tuple(r[k] for k in ("subject","unit","section","language","narrator")):r for r in old}
    urdu_voices=("urdu-fasih","urdu-aegis")
    records=[r for p in args.manifest for r in read(p)]
    if args.urdu_lab:
        records.extend(pilot(args.urdu_lab,args.assets,bundle))
    units={(u["subject"],u["slug"]):u for u in bundle["units"] if u["grade"]==1 and u["state"]=="published"}
    canonical={(*key,section):body for key,u in units.items() for section,body in sections(u)}
    active,archived,retired={},[],[]
    for track in records:
        key=record_key(track)
        subject,_,_,locale,_=key
        if track["Narrator"] in rejected["narrators"] or track["ModelVersion"] in rejected["modelVersions"]:
            retired.append({**track, "ReviewStatus": "rejected"})
            continue
        value=canonical.get(key[:3],{}).get(locale,"")
        if locale not in policy.get(subject,[]) or not value or hash_text(value)!=track["SourceHash"]:
            archived.append(track)
            continue
        active[key]=track
    queue=[]
    combinations=Counter()
    arabic=[]
    for prefix,body in canonical.items():
        if prefix[0] == "islamiyat" and (body.get("ar") or re.search(r"[ؠ-ۿ]", body.get("en", ""))):
            arabic.append(dict(subject=prefix[0], unit=prefix[1], section=prefix[2], language="ar",
                               status="verified-recitation-required"))
        for lang in policy.get(prefix[0], []):
            combinations[lang]+=1
            for name in {"en":("bella","adam"),"ps":("replacement-pending",),"ur":urdu_voices}[lang]:
                key=(*prefix,lang,name)
                value=old.get(key,{})
                category=value.get("category","")
                if key in active:
                    status={"en":"import-ready","ps":"replacement-available","ur":"experimental-excerpt"}[lang]
                elif lang=="ps":
                    status="replacement-voice-hold"
                elif lang=="ur":
                    status="native-source-and-review-hold"
                else:
                    status={"unsupported mixed-language":"held-mixed","licensing or quality hold":"held-quality"}.get(category,"queued")
                queue.append(dict(zip(("subject","unit","section","language","narrator"),key),
                                  status=status,source_hash=hash_text(body[lang]) if body.get(lang) else None))
    write(args.output/"import.json",bundle)
    write(args.output/"tracks.json",list(active.values()))
    write(args.output/"inactive-tracks.json",archived)
    write(args.output/"rejected-tracks.json",retired)
    write(args.output/"excluded-jobs.json",[v for k,v in old.items() if k[3] not in policy.get(k[0],[])])
    write(args.output/"queue.json",queue)
    write(args.output/"recitation-holds.json",arabic)
    print(dict(combinations),len(queue),dict(Counter(x["status"] for x in queue)),f"Arabic holds: {len(arabic)}")


def pilot(lab,assets,bundle):
    samples=lab/"samples/urdu-review"
    topics={f'{unit["slug"]}/{lesson["id"]}':(unit,lesson) for unit in bundle["units"]
            if unit["subject"]=="urdu" for lesson in unit["lessons"]}
    profiles={"fasih":("Urdu Fasih","ur_PK-fasih-medium-model"),
              "aegis":("Urdu Aegis","ur_PK-aegis_female-medium")}
    for row in read(samples/"catalog.json"):
        unit,lesson=topics[row["source"]]
        excerpt=row["text"]
        if any(lesson["body"][lang].split("\n\n")[-1]!=excerpt for lang in ("en","ps")):
            raise ValueError(f'Stale Urdu excerpt {row["source"]}')
        lesson["body"]["ur"]=excerpt
        voice=row["voice"]
        name,stem=profiles[voice]
        base=lab/"models/urdu"/voice
        version=hashlib.sha256((base/f"{stem}.onnx").read_bytes()).hexdigest()
        settings=dict(provider="piper-espeak-ur",excerpt=True,speed=.85,adapter="urdu-pilot-v1")
        desired=hash_text(json.dumps({"model":version,"settings":settings,"name":name},sort_keys=True))
        relative=Path("audio/grade-1/urdu")/unit["slug"]/lesson["id"]/f"ur/urdu-{voice}"/hash_text(desired+row["source_sha256"])/"64.mp3"
        dest=assets/relative
        dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(samples/row["url"],dest)
        yield dict(Grade=1,Subject="urdu",Unit=unit["slug"],Section=lesson["id"],Language="ur",
                   Narrator=f"urdu-{voice}",Label=name,Settings=settings,Experimental=True,
                   SourceHash=row["source_sha256"],ConfigHash=desired,ModelVersion=version,
                   DictionaryHash=hash_text("{}"),Path=relative.as_posix(),
                   AudioHash=hashlib.sha256(dest.read_bytes()).hexdigest(),Duration=row["seconds"],
                   GenerationSeconds=row["synthesis"],Bytes=dest.stat().st_size)


if __name__=="__main__":
    main()
