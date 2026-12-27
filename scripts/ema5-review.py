"""Extend the verified private EMA4 Science draft. No signer or release output."""
import gzip, hashlib, json, os, pathlib, re, subprocess, sys, tempfile
from collections import Counter
from xml.etree import ElementTree

def sha(data): return hashlib.sha256(data).hexdigest()
def require(ok,msg):
    if not ok: raise ValueError(msg)

def svg_check(data):
    require(len(data)<=2097152 and not re.search(rb'<!|<\?|url\s*\(',data,re.I),'unsafe picture')
    root=ElementTree.fromstring(data)
    allowed={'rx','height','fill','stroke','y','width','stroke-width','x','role','cx','viewBox',
             'stroke-linejoin','font-size','d','text-anchor','font-family','r','font-weight','cy'}
    for node in root.iter():
        require(node.tag in {'{http://www.w3.org/2000/svg}'+t for t in ('svg','g','path','rect','circle','text')},'SVG tag')
        require(set(node.attrib)<=allowed,'SVG attribute')
    require(root.tag.endswith('}svg') and 'viewBox' in root.attrib,'SVG dimensions')

def main():
    os.umask(0o077)
    mobile=pathlib.Path(sys.argv[1]).resolve()
    pin=sha((mobile/'src/courseRegistry.json').read_bytes())
    require(pin=='05d2d16bc95c1965b82738b88452420d044de06141dc2e95efa5e24db2229164','registry')
    local=pathlib.Path('output/local')
    prev=local/'ema4-g2-science'
    out=local/'ema5-g2-science'
    source=pathlib.Path('curriculum/grade-2-v2/science.json')
    authored=json.loads(source.read_bytes())['units']
    draft=json.loads((prev/'draft.json').read_bytes())
    review=json.loads((prev/'review.json').read_bytes())
    book=draft['book']
    require(book['course']=='g2-science' and review['registry']==pin and review['source']==sha(source.read_bytes()),'source pin')
    require(len(authored)==len(book['units'])==10 and len(draft['items'])==111,'base scope')
    root=local/'unified-classroom'
    saved={u['slug']:u for u in json.loads((root/'import.json').read_bytes())['units'] if u['grade']==2 and u['subject']=='science'}
    out.mkdir(mode=0o700)
    book['revision']+=1
    for item,record in zip(draft['items'],review['assets'],strict=True):
        for field,digest in [('original','original'),('data','derivative')]:
            path=prev/item[field]
            require(sha(path.read_bytes())==record[digest],'changed base asset')
            item[field]=os.path.relpath(path,out)
    audit=json.loads((root/'narration-manifest.json').read_bytes())
    records={a['AudioHash']:a for a in audit}
    require(len(records)==len(audit),'duplicate audio provenance')
    profiles=json.loads(pathlib.Path('narration/profiles.json').read_bytes())
    held=[]
    for asset in review['assets']:
        if 'voiceId' not in asset: continue
        row=records[asset['original']]
        voice=asset['voiceId']
        profile=profiles['omnivoice-pbu' if voice=='omnivoice-peshawari' else voice]
        require(row['SourceHash']==asset['source'] and row['Narrator']==asset['narrator'] and
                row['Grade']==2 and row['Subject']=='science' and row['Unit']==asset['unit'] and
                row['Language']==asset['locale'],'provenance mismatch')
        settings=row['Settings']
        asset['provenance']=dict(profile=profile['id'],mode=profile['mode'],model=row['ModelVersion'],
                                 configuration=row['ConfigHash'],revision=settings.get('revision'),
                                 runtime=settings.get('runtime'),speed=settings.get('speed'))
        if voice=='omnivoice-peshawari':
            require(settings['revision']=='017094167b5c9ed565a5076ac9b3b93c5ecf5c73' and
                    settings['runtime']=='a650381a67905fd6ad08b323ed026b042a07b623' and
                    settings['quantization']=='Q8_0' and settings['languageCode']=='pbu','OmniVoice settings')
        else:
            require(row['ModelVersion']=='1be3dd826c72d22d97376b8539c90ea1890bee11eaac67bc51b59f6ee5f4b11b','Kokoro fingerprint')
    pictures=[]
    worksheet_jobs=[]
    for u,entry in zip(authored,book['units'],strict=True):
        slug=u['slug']
        require(slug==entry['id'] and re.fullmatch('[a-z0-9-]+',slug),'unit')
        require(u['activities']==saved[slug]['activities'] and len(u['activities'])==1,'activity source')
        for page,l in zip(entry['pages'],u['lessons'],strict=True):
            require(page['id']==l['id'] and page['body']==l['body'] and page['label']==l['label'],'lesson')
        folder=out/slug
        folder.mkdir()
        resources=saved[slug]['resources']
        picture,=[r for r in resources if r['kind']=='illustration']
        path=root/picture['path']
        data=path.read_bytes()
        require(data.decode().strip()==u['illustration']['svg'].strip(),'SVG source')
        svg_check(data)
        (folder/'source.svg').write_bytes(data)
        pictures.append(slug)
        pic=dict(id=picture['id'],original=sha(data),alt=u['illustration']['label'])
        entry['study']=dict(illustration=pic,worksheets=[])
        entry['practice']=[]
        activity=u['activities'][0]
        require(len(activity['rounds'])==7,'round count')
        for r in activity['rounds']:
            require(r['resourceId']==pic['id'],'picture association')
            choices=r['choices']
            order=[c['id'] for c in choices]
            answer=r['answer']
            require(len(set(order))==len(order) and isinstance(answer,list) and all(x in order for x in answer),'practice order')
            row=dict(id=r['id'],resourceId=pic['id'],prompt=r['prompt'],tiles=[c['label'] for c in choices],
                     take=len(answer),solution=[order.index(x) for x in answer],hint=r['hint'],explain=r['explanation'])
            animal_order=(slug,activity['id'],r['id'],r['resourceId'],len(order),len(answer))==(
                'animal-features','animal-feature-evidence','round-5','review-illustration',5,4)
            if len(order)**len(answer)>256 and (len(order),len(answer))!=(6,4) and not animal_order:
                held.append(dict(unit=slug,activity=activity['id'],round=r['id'],reason='reader selection limit',source=sha(json.dumps(r,sort_keys=True).encode())))
                continue
            entry['practice'].append(row)
        require(len(u['homework'])==7,'worksheet scope')
        for n,h in enumerate(u['homework'],1):
            require(set(h)=={'en','ps'},'worksheet locales')
            for lang in ('en','ps'):
                rid=f'homework-{n}'
                r,=[r for r in resources if r['kind']=='homework' and r['id']==f'review-homework-{lang}-{n}' and r['language']==lang]
                path=root/r['path']
                require(path.name==f'homework-{lang}-{n}.pdf' and path.parent== (root/picture['path']).parent,'worksheet path')
                worksheet_jobs.append((entry,lang,rid,path,sha(h[lang].encode())))
    (out/'pictures.json').write_text(json.dumps(pictures))
    subprocess.run(['node',str(pathlib.Path(__file__).with_name('ema5-pictures.mjs')),str(mobile),str(out)],check=True)
    def add(item,original,path,**metadata):
        data=path.read_bytes()
        require(len(data)<=2097152,'asset limit')
        item.update(original=os.path.relpath(original,out),data=str(path.relative_to(out)))
        draft['items'].append(item)
        review['assets'].append(dict(**metadata,unit=item['unit'],original=sha(original.read_bytes()),derivative=sha(data),bytes=len(data)))
    for entry in book['units']:
        slug=entry['id']
        folder=out/slug
        add(dict(unit=slug,resourceId=entry['study']['illustration']['id'],provenance='isolated Chromium SVG raster'),
            folder/'source.svg',folder/'picture.rgbz',binding='activity',resourceId=entry['study']['illustration']['id'])
    with tempfile.TemporaryDirectory() as temp:
        renderer=pathlib.Path(temp)/'preview'
        subprocess.run(['swiftc',str(mobile/'tools/preview-pages.swift'),'-o',str(renderer)],check=True)
        for entry,lang,rid,path,text_hash in worksheet_jobs:
            slug=entry['id']
            folder=out/slug/lang/rid
            folder.mkdir(parents=True)
            data=path.read_bytes()
            require(data.startswith(b'%PDF-') and len(data)<=2097152,'PDF bounds')
            subprocess.run([str(renderer),str(path),str(folder)],check=True)
            count=len(list(folder.glob('*.gray')))
            require(1<=count<=5,'worksheet pages')
            entry['study']['worksheets'].append(dict(id=rid,locale=lang,page='',original=sha(data),count=count))
            for number in range(1,count+1):
                raw=(folder/f'{number}.gray').read_bytes()
                require(len(raw)==1024*1448,'gray pixels')
                target=folder/f'{number}.grayz'
                target.write_bytes(gzip.compress(raw,mtime=0))
                add(dict(unit=slug,resourceId=rid,locale=lang,page='',number=number,count=count,provenance='B preview-pages.swift'),
                    path,target,binding='worksheet',locale=lang,resourceId=rid,number=number,sourceText=text_hash)
    total=sum(x['bytes'] for x in review['assets'])
    require(len(draft['items'])<=384 and total+len(json.dumps(book,ensure_ascii=False).encode())<=64<<20,'course bounds')
    require(not held and sum(len(u['practice']) for u in book['units'])==70,'Incomplete Science practice')
    review['courseSha256']=sha(json.dumps(book,ensure_ascii=False,separators=(',',':')).encode())
    for asset in review['assets']:
        if asset.get('binding') in ('worksheet','activity'): asset['source']=review['courseSha256']
    review.update(held=held,scope='EMA5 review-only',rounds=sum(len(u['practice']) for u in book['units']),mediaBytes=total)
    for name,obj in [('review',review),('draft',draft)]:
        (out/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2))
    print(len(draft['items']),total,review['rounds'],held)
if __name__=='__main__': main()
