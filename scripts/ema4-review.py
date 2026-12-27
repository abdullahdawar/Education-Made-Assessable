"""Bounded offline review. Only one explicitly selected course produces derivatives."""
import argparse, hashlib, json, gzip, pathlib, re, subprocess, sys, os
from collections import Counter

def sha(b): return hashlib.sha256(b).hexdigest()
def require(ok,reason):
    if not ok: raise ValueError(reason)

def frames(b):
    rates=(0,8,16,24,32,40,48,56,64,80,96,112,128,144,160,0)
    i=n=0
    while i+4<=len(b):
        a,h,r,c=b[i:i+4]
        rate=rates[r>>4]
        if a!=255 or h&254!=242 or r&12!=4 or c>>6!=3 or c&3==2 or not rate: return 0
        i+=rate*3+(r>>1&1)
        n+=1
    return n if i==len(b) and 3<=n<=25000 else 0

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('mobile',type=pathlib.Path)
    parser.add_argument('course')
    args=parser.parse_args()
    mobile=args.mobile.resolve()
    raw=(mobile/'src/courseRegistry.json').read_bytes()
    require(sha(raw)=='05d2d16bc95c1965b82738b88452420d044de06141dc2e95efa5e24db2229164','registry pin')
    registry=json.loads(raw)
    course=args.course
    require(registry.get(course)=='review-required','unknown or withheld course')
    require(list(registry.values()).count('review-required')==33 and len(registry)==39,'registry size')
    root=pathlib.Path('output/local/unified-classroom')
    units={}
    for u in json.loads((root/'import.json').read_bytes())['units']:
        key=f"g{u['grade']}-{u['subject']}"
        require(key in registry,'unregistered source')
        group=units.setdefault(key,{})
        require(u['slug'] not in group,'duplicate unit')
        group[u['slug']]=u
    require(set(units)==set(registry) and sum(map(len,units.values()))==379,'source inventory')
    inv=json.loads((root/'narration-inventory.json').read_bytes())
    counts={k:dict(status=registry[k],units=len(v),lessons=sum(len(u['lessons']) for u in v.values()),
                   voices=Counter(),missing=Counter()) for k,v in units.items()}
    for a in inv['missing']:
        counts[f"g{a['grade']}-{a['subject']}"]['missing'][a['status']+'/'+a['language']]+=1
    tracks=[]
    for a in inv['tracks']:
        key=f"g{a['grade']}-{a['subject']}"
        counts[key]['voices'][a['voice']]+=1
        if key==course: tracks.append(a)
    grade,subject=course.split('-',1)
    if grade=='g1':
        crosswalk=json.loads(pathlib.Path('docs/grade-1-stream-b-source-map.json').read_bytes())
        require(not any(l['course']==course and l['priorMismatch'] for l in crosswalk['lessons']),'Grade 1 disputed bodies require reconciliation')
        require(subject!='urdu','Grade 1 Urdu incomplete')
    source=pathlib.Path('curriculum')/('grade-'+grade[1:]+'-v2')/(subject+'.json')
    authored=json.loads(source.read_bytes())['units']
    require([u['slug'] for u in authored]==list(units[course]),'unit order')
    sys.path.insert(0,str(mobile/'tools'))
    from g2 import practice
    langs=['en'] if subject=='english' else ['ur'] if subject=='urdu' else ['en','ps']
    out=root.parent/('ema4-'+course)
    os.umask(0o077)
    out.mkdir(mode=0o700)
    draft=[]
    matched=set()
    items=[]
    evidence=[]
    held=Counter()
    gaps=[]
    illustrations=[]
    for u in authored:
        slug=u['slug']
        saved=units[course][slug]
        require(u['label']==saved['label'] and u['activities']==saved['activities'],slug)
        pages=[]
        for l,s in zip(u['lessons'],saved['lessons'],strict=True):
            require(l['body']==s['body'] and l['label']==s['label'] and set(l['body'])==set(langs),slug)
            pages.append(dict(id=l['id'],label=l['label'],body=l['body'],hashes={k:sha(t.encode()) for k,t in l['body'].items()}))
        require(len({p['id'] for p in pages})==len(pages),'duplicate page')
        rounds,excluded=practice(u,langs,int(grade[1:]))
        held.update(excluded)
        entry=dict(id=slug,label=u['label'],pages=pages,programs=[])
        if rounds: entry['practice']=rounds
        draft.append(entry)
        for r in saved['resources']:
            if r['kind']=='illustration':
                illustrations.append(dict(unit=slug,id=r['id'],sha256=sha((root/r['path']).read_bytes())))
        for lang in langs:
            matches=[r for r in saved['resources'] if r['kind']=='notes' and r['language']==lang]
            require(len(matches)==1,'notes mapping')
            pdf=root/matches[0]['path']
            original=pdf.read_bytes()
            require(len(original)<=2097152 and original.startswith(b'%PDF-'),'PDF bounds')
            folder=out/slug/lang
            folder.mkdir(parents=True)
            subprocess.run(['swift',str(mobile/'tools/preview-pages.swift'),str(pdf),str(folder)],check=True)
            count=len(list(folder.glob('*.gray')))
            require(1<=count<=5,'page count')
            for n in range(1,count+1):
                pixels=(folder/f'{n}.gray').read_bytes()
                require(len(pixels)==1024*1448,'pixel count')
                data=gzip.compress(pixels,mtime=0)
                path=folder/f'{n}.grayz'
                path.write_bytes(data)
                items.append(dict(unit=slug,page='',locale=lang,number=n,count=count,provenance='B preview-pages.swift',
                                  original=os.path.relpath(pdf,out),data=str(path.relative_to(out))))
                evidence.append(dict(unit=slug,locale=lang,number=n,original=sha(original),derivative=sha(data),bytes=len(data)))
        for p in pages:
            for lang in langs:
                variants=[a for a in tracks if a['unit']==slug and a['lesson']==p['id'] and a['language']==lang]
                if not variants: gaps.append([slug,p['id'],lang])
                for a in sorted(variants,key=lambda x:x['voice']):
                    matched.add(a['audioHash'])
                    voice={'adam':'adam','bella':'bella','omnivoice-pbu-review':'omnivoice-peshawari','omnivoice-pbu':'omnivoice-peshawari'}.get(a['voice'])
                    if not voice:
                        held['unsupportedVoice']+=1
                        continue
                    require(a['distribution']=='private-review' and a['sourceHash']==p['hashes'][lang],'source mismatch')
                    require(sum(x['hashes'][lang]==a['sourceHash'] for x in pages)==1,'ambiguous source')
                    original=root/a['path']
                    b=original.read_bytes()
                    require(sha(b)==a['audioHash'],'audio mismatch')
                    data=b[44:] if b[:10]==bytes.fromhex('49443304000000000022') else b
                    require(frames(data)>0,'MP3 frames')
                    path=out/(a['audioHash']+'.mp3')
                    path.write_bytes(data)
                    items.append(dict(unit=slug,page=p['id'],locale=lang,voiceId=voice,provenance=a['narrator'],
                                      original=os.path.relpath(original,out),data=path.name))
                    evidence.append(dict(unit=slug,page=p['id'],locale=lang,voiceId=voice,narrator=a['narrator'],
                                         original=sha(b),derivative=sha(data),source=a['sourceHash'],bytes=len(data),frames=frames(data)))
    require(len(matched)==len(tracks),'unmapped or repeated audio')
    require(len(items)<=192 and sum(a['bytes'] for a in evidence)<=64<<20,'media limit')
    book=dict(mode='reader',course=course,title=f'Grade {grade[1:]} {subject.title()}',revision=1,units=draft)
    require(len(json.dumps(book,ensure_ascii=False).encode())<=4<<20,'course limit')
    review=dict(status='review-only',registry=sha(raw),courses=counts,course=course,held=held,gaps=gaps,
                illustrations=illustrations,assets=evidence,source=sha(source.read_bytes()))
    for name,value in [('review',review),('draft',dict(book=book,items=items))]:
        (out/(name+'.json')).write_text(json.dumps(value,ensure_ascii=False,indent=2))
    print(course,len(draft),len(items),sum(a['bytes'] for a in evidence),held,gaps)

if __name__=='__main__': main()
