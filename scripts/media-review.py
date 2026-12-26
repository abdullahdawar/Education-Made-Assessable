import pathlib, json, hashlib, re, collections
p=pathlib.Path('output/local/unified-classroom')
rows=collections.defaultdict(list)
def digest(b): return hashlib.sha256(b).hexdigest()
def add(b,kind,**meta):
    rows[digest(b)].append(dict(kind=kind,bytes=len(b),oversize=len(b)>2097152,**meta))
for u in json.loads((p/'import.json').read_bytes())['units']:
    loc=dict(grade=u['grade'],subject=u['subject'],unit=u['slug'])
    for i,l in enumerate(u['lessons']):
        for lang,t in l['body'].items():
            if isinstance(t,str): add(t.encode(),'text',**loc,index=i,language=lang)
    for r in u['resources']:
        if r['path'].endswith('.pdf'):
            b=(p/r['path']).read_bytes()
            add(b,'pdf',**loc,language=r['language'],resource=r['id'],counts=[int(n) for n in re.findall(rb'/Count\s+(\d+)',b)])
for a in json.loads((p/'narration-inventory.json').read_bytes())['tracks']:
    b=(p/a['path']).read_bytes()
    if digest(b)!=a['audioHash']: raise ValueError('media mismatch')
    add(b,'mp3',**{k:a[k] for k in ('grade','subject','unit','language','lesson','sourceHash','voice')},sourceMatch=a['sourceHash'] in rows)
print(json.dumps(dict(status='review-only',assets=rows)))
