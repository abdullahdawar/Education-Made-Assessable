"""Offline unsigned course inventory. No signing, entitlement or transport output."""
import collections, gzip, hashlib, json, os, pathlib, re, subprocess, sys, tempfile
from xml.etree import ElementTree
from concurrent.futures import ThreadPoolExecutor
from importlib import import_module
frames=import_module('ema4-review').frames
P=pathlib.Path
def sha(data): return hashlib.sha256(data).hexdigest()
def compact(obj): return json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
def read(path): return json.loads(path.read_bytes())
def store(path,obj): path.write_bytes(compact(obj))
def require(ok,detail):
    if not ok: raise ValueError(detail)

def picture(data):
    require(len(data)<2097152 and not re.search(rb'<!|<\?|url\s*\(',data,re.I),'active artwork')
    allowed=set('stroke-linejoin fill cx d transform stroke-linecap stroke font-weight stroke-dasharray unicode-bidi role r stroke-width rx y fill-opacity ry text-anchor font-family direction cy height points width lang x font-size viewBox'.split())
    for n in ElementTree.fromstring(data).iter():
        require(n.tag.split('}')[-1] in 'svg title g rect circle text path polygon ellipse'.split() and set(n.attrib)<=allowed,'SVG policy')

def pdf(job):
    renderer,source,dest,record=job
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([str(renderer),str(source),tmp],check=True,capture_output=True)
        pages=list(P(tmp).glob('*.gray'))
        require(1<=len(pages)<=5,'page limit')
        result=[]
        for i in range(1,len(pages)+1):
            raw=(P(tmp)/f'{i}.gray').read_bytes()
            require(len(raw)==1024*1448,'invalid gray')
            data=gzip.compress(raw,mtime=0)
            require(len(data)<=2097152,'compressed page limit')
            path=dest/f'{i}.grayz'
            path.write_bytes(data)
            result.append(dict(record,number=i,count=len(pages),derivative=sha(data),bytes=len(data),file=str(path.relative_to(dest.parents[1]))))
        return result

def main():
    os.umask(0o077)
    mobile=P(sys.argv[1]).resolve()
    registry=(mobile/'src/courseRegistry.json').read_bytes()
    require(sha(registry)=='05d2d16bc95c1965b82738b88452420d044de06141dc2e95efa5e24db2229164','registry')
    ids=sorted(k for k,v in json.loads(registry).items() if v=='review-required')
    require(len(ids)==33,'scope')
    root=P('output/local/unified-classroom')
    out=root.parent/'ema-batch'
    out.mkdir(mode=0o700)
    schools=collections.defaultdict(list)
    for u in read(root/'import.json')['units']:
        schools[f"g{u['grade']}-{u['subject']}"].append(u)
    require(set(schools)==set(json.loads(registry)),'unmapped course')
    inv=read(root/'narration-inventory.json')
    audio=collections.defaultdict(list)
    for a in inv['tracks']:
        audio[f"g{a['grade']}-{a['subject']}"].append(a)
    cross=read(P('docs/grade-1-stream-b-source-map.json'))['lessons']
    index={}
    with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(max_workers=2) as pool:
        renderer=P(tmp)/'preview'
        subprocess.run(['swiftc',str(mobile/'tools/preview-pages.swift'),'-o',str(renderer)],check=True)
        for course in ids:
            folder=out/course
            folder.mkdir()
            grade,subject=course.split('-',1)
            langs=['en'] if subject=='english' else ['ur'] if subject=='urdu' else ['en','ps']
            src=read(P(f'curriculum/grade-{grade[1:]}-v2/{subject}.json'))['units']
            authored={u['slug']:u for u in src}
            rows=schools[course]
            held=[]
            units=[]
            assets=[]
            pictures=[]
            jobs=[]
            voices=collections.Counter()
            available=collections.Counter()
            lessons=0
            rounds=0
            eligible=0
            for u in rows:
                slug=u['slug']
                require(re.fullmatch('[a-z0-9_-]+',slug),'unsafe unit')
                unitdir=folder/slug
                unitdir.mkdir()
                original=authored.get(slug)
                mapped=original and len(original['lessons'])==len(u['lessons'])
                pages=[]
                for i,l in enumerate(u['lessons']):
                    if grade=='g1':
                        candidates=[x for x in cross if x['course']==course and x['unit']==slug and
                                    any(x['hashes'].get(k)==sha(l['body'].get(k,'').encode()) for k in langs)]
                        if len(candidates)!=1:
                            held.append([slug,i,'missing-or-ambiguous-lesson'])
                            continue
                        x=candidates[0]
                        pid=x['id']
                    elif mapped:
                        x=original['lessons'][i]
                        pid=x['id']
                    else:
                        held.append([slug,i,'missing-source'])
                        continue
                    body={}
                    for lang in langs:
                        text=l['body'].get(lang)
                        valid=text and (x['hashes'].get(lang)==sha(text.encode()) and lang not in x['priorMismatch'] if grade=='g1' else x['body'].get(lang)==text)
                        if valid: body[lang]=text
                        else: held.append([slug,pid,lang,'absent-disputed-or-mismatched'])
                    if body:
                        label={k:v for k,v in l['label'].items() if k in body}
                        pages.append(dict(id=pid,label=label,body=body,hashes={k:sha(v.encode()) for k,v in body.items()}))
                lessons+=len(pages)
                complete=len(pages)==len(u['lessons']) and all(set(p['body'])==set(langs) for p in pages)
                if complete: eligible+=1
                entry=dict(id=slug,label={k:v for k,v in u['label'].items() if k in langs},pages=pages,programs=[])
                units.append(entry)
                for a in (t for t in audio[course] if t['unit']==slug):
                    available[a['voice']]+=1
                    voice={'adam':'adam','bella':'bella','omnivoice-pbu':'omnivoice-peshawari','omnivoice-pbu-review':'omnivoice-peshawari'}.get(a['voice'])
                    match=[p for p in pages if p['id']==a['lesson'] and p['hashes'].get(a['language'])==a['sourceHash']]
                    if not voice or len(match)!=1 or a['distribution']!='private-review':
                        held.append([slug,a['lesson'],a['voice'],'unsupported-voice-or-unmatched-body'])
                        continue
                    b=(root/a['path']).read_bytes()
                    require(sha(b)==a['audioHash'],'audio integrity')
                    data=b[44:] if b[:10]==bytes.fromhex('49443304000000000022') else b
                    require(frames(data) and len(data)<=2097152,'MP3 bounds')
                    path=unitdir/(a['audioHash']+'.mp3')
                    path.write_bytes(data)
                    voices[voice]+=1
                    assets.append(dict(binding='lesson',unit=slug,page=a['lesson'],locale=a['language'],voiceId=voice,
                        narrator=a['narrator'],source=a['sourceHash'],original=sha(b),derivative=sha(data),bytes=len(data),file=str(path.relative_to(folder))))
                for activity in u['activities']:
                    if 'rounds' not in activity:
                        held.append([slug,activity['id'],'specialized-engine'])
                    for r in activity.get('rounds',[]):
                        rounds+=1
                        if not r.get('resourceId'):
                            held.append([slug,r['id'],'no-picture-binding'])
                        elif course!='g2-science':
                            held.append([slug,r['id'],'outside-study-scope'])
                for r in u['resources']:
                    path=root/r['path']
                    lang=r.get('language')
                    if not complete or (lang and lang not in langs):
                        held.append([slug,r['id'],'incomplete-or-excluded-locale'])
                        continue
                    data=path.read_bytes()
                    if r['kind']=='illustration':
                        if not original or (original.get('illustration') or {}).get('svg','').strip()!=data.decode().strip():
                            held.append([slug,r['id'],'artwork-source-unconfirmed'])
                            continue
                        picture(data)
                        (unitdir/'source.svg').write_bytes(data)
                        pictures.append(slug)
                        assets.append(dict(binding='activity',unit=slug,resourceId=r['id'],original=sha(data),alt=original['illustration']['label']))
                    elif r['kind'] in ('homework','notes'):
                        require(data.startswith(b'%PDF-') and len(data)<=2097152,'PDF size')
                        dest=unitdir/r['id']
                        dest.mkdir()
                        rec=dict(binding=r['kind'],unit=slug,resourceId=r['id'],locale=lang,original=sha(data))
                        jobs.append(pool.submit(pdf,(renderer,path,dest,rec)))
            store(folder/'pictures.json',pictures)
            if pictures:
                subprocess.run(['node',str(P(__file__).with_name('ema5-pictures.mjs')),str(mobile),str(folder)],check=True)
            for a in assets:
                if a['binding']=='activity':
                    path=folder/a['unit']/'picture.rgbz'
                    data=path.read_bytes()
                    a.update(derivative=sha(data),bytes=len(data),file=str(path.relative_to(folder)))
            for job in jobs: assets.extend(job.result())
            book=dict(course=course,units=units,mode='reader',revision=1,title=course)
            store(folder/'reading.json',book)
            counts=collections.Counter(a['binding'] for a in assets)
            total=sum(a['bytes'] for a in assets)
            raw=total+len(compact(book))
            report=dict(course=course,status='review-only',units=len(rows),completeUnits=eligible,lessons=lessons,
                sourceLessons=sum(len(u['lessons']) for u in rows),rounds=rounds,voices=voices,available=available,counts=counts,
                assets=len(assets),mediaBytes=total,readingBytes=len(compact(book)),rawReviewBytes=raw,
                overAssetLimit=len(assets)>384,overRawLimit=raw>64<<20,overUnitLimit=len(rows)>10,
                missing=[{k:a[k] for k in ('unit','lesson','language','status','sourceHash')} for a in inv['missing'] if f"g{a['grade']}-{a['subject']}"==course],
                held=held,admission='g2-science-only' if course=='g2-science' else 'outside-EMA5')
            store(folder/'index.json',dict(report,media=assets))
            index[course]={k:v for k,v in report.items() if k not in ('held','missing')}
            store(out/'index.json',index)
            print(course,eligible,lessons,len(assets),raw,flush=True)
if __name__=='__main__': main()
