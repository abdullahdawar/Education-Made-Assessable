"""Local review metadata only. No entitlement, signing or network access."""
import collections, hashlib, json, gzip, pathlib, re
root=pathlib.Path('output/local/unified-classroom')
out=root.parent/'ema4-review'
def sha(b): return hashlib.sha256(b).hexdigest()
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
courses={}
units={}
for u in json.loads((root/'import.json').read_bytes())['units']:
    course=f"g{u['grade']}-{u['subject']}"
    key=course,u['slug']
    if key in units: raise ValueError('duplicate unit')
    units[key]=u
    c=courses.setdefault(course,dict(units=0,voices={},missing={},notes=0,estimatedPages=0,bytes=0,held=True))
    c['units']+=1
    for r in u['resources']:
        if r['kind']=='notes':
            b=(root/r['path']).read_bytes()
            c['notes']+=1
            c['estimatedPages']+=max(map(int,re.findall(rb'/Count\s+(\d+)',b)),default=0)
            c['bytes']+=len(b)
inventory=json.loads((root/'narration-inventory.json').read_bytes())
for a in inventory['missing']:
    c=courses[f"g{a['grade']}-{a['subject']}"]
    k=a['status']+'/'+a['language']
    c['missing'][k]=c['missing'].get(k,0)+1
candidate=[]
for a in inventory['tracks']:
    course=f"g{a['grade']}-{a['subject']}"
    c=courses[course]
    u=units[course,a['unit']]
    b=(root/a['path']).read_bytes()
    if sha(b)!=a['audioHash']: raise ValueError('audio changed')
    matches=[i for i,l in enumerate(u['lessons']) if sha(l['body'].get(a['language'],'').encode())==a['sourceHash']]
    v=c['voices'].setdefault(a['voice'],dict(count=0,compatible=0,unique=0))
    v['count']+=1
    n=frames(b)
    stripped=b[44:] if b[:10]==bytes.fromhex('49443304000000000022') else b
    clean=frames(stripped)
    v['frameOnly']=v.get('frameOnly',0)+bool(clean)
    v['compatible']+=bool(n)
    v['unique']+=len(matches)==1
    c['bytes']+=len(b)
    if course=='g2-science' and a['unit']=='animal-features':
        if len(matches)!=1: raise ValueError('ambiguous')
        if clean:
            (out/(a['audioHash']+'.mp3')).write_bytes(stripped)
        candidate.append(dict(index=matches[0],frames=n,frameOnly=clean,derivative=sha(stripped),bytes=len(b),**{k:a[k] for k in ('lesson','voice','narrator','sourceHash','audioHash','language')}))
notes=[]
for lang in ('en','ps'):
    pdf=(root/f'resources/grade-2-animal-features-review/lecture-{lang}.pdf').read_bytes()
    for page in (1,2):
        raw=(out/lang/f'{page}.gray').read_bytes()
        if len(raw)!=1024*1448: raise ValueError('pixels')
        data=gzip.compress(raw,mtime=0)
        (out/lang/f'{page}.grayz').write_bytes(data)
        notes.append(dict(original=sha(pdf),sha256=sha(data),bytes=len(data),page=page,locale=lang))
(out/'review.json').write_text(json.dumps(dict(courses=courses,tracks=candidate,notes=notes,status='review-only'),indent=2))
print(len(courses),[(a['lesson'],a['voice'],a['frames']) for a in candidate])
print(sum(x['bytes'] for x in notes),sum(v['compatible'] for c in courses.values() for v in c['voices'].values()))
print([(k,c['estimatedPages']+sum(v['count'] for v in c['voices'].values())) for k,c in courses.items() if c['estimatedPages']+sum(v['count'] for v in c['voices'].values())>192])
# Produce a private, unsigned mapping. No expiry or release decision is supplied.
u=units['g2-science','animal-features']
pages=[]
for i,l in enumerate(u['lessons']):
    ids={a['lesson'] for a in candidate if a['index']==i}
    if len(ids)!=1: raise ValueError('unresolved page')
    pages.append(dict(id=ids.pop(),label=l['label'],body=l['body'],hashes={k:sha(t.encode()) for k,t in l['body'].items()}))
book=dict(mode='reader',course='g2-science',title='Animal Features',revision=1,
          units=[dict(id=u['slug'],label=u['label'],programs=[],pages=pages)])
items=[]
for a in candidate:
    voice={'adam':'adam','bella':'bella','omnivoice-pbu-review':'omnivoice-peshawari'}[a['voice']]
    original=next(x['path'] for x in inventory['tracks'] if x['audioHash']==a['audioHash'])
    items.append(dict(unit=u['slug'],page=a['lesson'],locale=a['language'],voiceId=voice,
                      provenance=a['narrator'],original='../unified-classroom/'+original,data=a['audioHash']+'.mp3'))
for a in notes:
    lang=a['locale']
    items.append(dict(unit=u['slug'],page='',locale=lang,number=a['page'],count=2,
                      provenance='B preview-pages.swift',original='../unified-classroom/resources/grade-2-animal-features-review/lecture-'+lang+'.pdf',
                      data=f"{lang}/{a['page']}.grayz"))
(out/'draft.json').write_text(json.dumps(dict(book=book,items=items),ensure_ascii=False))
