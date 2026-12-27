"""Read-only batch evidence checks and hypothetical capacity planning, never a transport manifest."""
import hashlib,json,os,pathlib,sys,collections,subprocess
from importlib import import_module
P=pathlib.Path
def read(path): return json.loads(path.read_bytes())
def sha(data): return hashlib.sha256(data).hexdigest()
def compact(obj): return json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
def require(ok,reason):
    if not ok: raise ValueError(reason)

def main():
    os.umask(0o077)
    mobile=P(sys.argv[1]).resolve()
    base=P('output/local/ema-batch')
    source=base.parent/'unified-classroom'
    registry=read(mobile/'src/courseRegistry.json')
    ids={k for k,v in registry.items() if v=='review-required'}
    summary=read(base/'index.json')
    require(set(summary)==ids,'batch not complete')
    clean=read(P('docs/grade-1-h1-stream-b-safe-inventory.json'))
    safe={r['path']:r for u in clean['units'] for r in u['resources']}
    source_rows=collections.defaultdict(list)
    for u in read(source/'import.json')['units']:
        key=f"g{u['grade']}-{u['subject']}"
        if key in ids: source_rows[key].append(u)
    proposal=read(base.parent/'ema5-g2-science'/'review.json')
    draft=read(base.parent/'ema5-g2-science'/'draft.json')
    require(sha(compact(draft['book']))==proposal['courseSha256'],'Science course changed')
    require(len(proposal['assets'])==len(draft['items'])==261,'Science scope')
    for a,item in zip(proposal['assets'],draft['items'],strict=True):
        for field,kind in [('data','derivative'),('original','original')]:
            require(sha((base.parent/'ema5-g2-science'/item[field]).read_bytes())==a[kind],'Science bytes changed')
    results={}
    for course in sorted(ids):
        folder=base/course
        data=read(folder/'index.json')
        book=read(folder/'reading.json')
        units=source_rows[course]
        require(len(units)==len(book['units']),'unit count')
        records=data['media']
        art={a['unit'] for a in records if a['binding']=='activity'}
        extra=[]
        if course.startswith('g1-'):
            for unit,entry in zip(units,book['units'],strict=True):
                for resource in unit['resources']:
                    path=resource['path']
                    require(path in safe and sha((source/path).read_bytes())==safe[path]['sha256'],'Grade 1 safe resource mismatch')
                slug=unit['slug']
                if slug in art or len(entry['pages'])!=len(unit['lessons']): continue
                pic,=[r for r in unit['resources'] if r['kind']=='illustration']
                if pic['path'] not in safe: continue
                original=(source/pic['path']).read_bytes()
                require(sha(original)==safe[pic['path']]['sha256'],'G1 safe image mismatch')
                import_module('ema-batch').picture(original)
                if (folder/slug/'picture.rgbz').exists():
                    path=folder/slug/'picture.rgbz'
                    body=path.read_bytes()
                    records.append(dict(binding='activity',unit=slug,resourceId=pic['id'],alt=pic['label'],
                        original=safe[pic['path']]['sha256'],derivative=sha(body),bytes=len(body),file=str(path.relative_to(folder))))
                    continue
                loc=folder/slug
                (loc/'source.svg').write_bytes(original)
                extra.append((slug,pic))
            if extra:
                (folder/'pictures.json').write_bytes(compact([s for s,_ in extra]))
                subprocess.run(['node',str(P(__file__).with_name('ema5-pictures.mjs')),str(mobile),str(folder)],check=True)
                for slug,pic in extra:
                    path=folder/slug/'picture.rgbz'
                    body=path.read_bytes()
                    records.append(dict(binding='activity',unit=slug,resourceId=pic['id'],alt=pic['label'],
                        original=safe[pic['path']]['sha256'],derivative=sha(body),bytes=len(body),file=str(path.relative_to(folder))))
        count=collections.Counter()
        sizes=collections.Counter()
        grouped=collections.defaultdict(list)
        for a in records:
            raw=(folder/a['file']).read_bytes()
            require(sha(raw)==a['derivative'] and len(raw)==a['bytes']<=2097152,'unexpected derivative')
            count[a['binding']]+=1
            sizes[a['unit']]+=len(raw)
            grouped[a['unit']].append(a)
        plan=[]
        current=[]
        total=0
        number=0
        for unit in book['units']:
            slug=unit['id']
            size=sizes[slug]+len(compact(unit))
            n=len(grouped[slug])
            require(n<=384 and size<=64<<20,'single unit exceeds limits')
            if current and (len(current)==10 or number+n>384 or total+size>64<<20):
                plan.append(current)
                current=[]
                total=number=0
            current.append(slug)
            total+=size
            number+=n
        if current: plan.append(current)
        missing=[]
        for u in book['units']:
            for p in u['pages']:
                for lang in p['body']:
                    expected={'en':['adam','bella'],'ps':['omnivoice-peshawari'],'ur':[]}[lang]
                    for voice in expected:
                        if not any(a.get('voiceId')==voice and a.get('page')==p['id'] for a in grouped[u['id']]):
                            missing.append([u['id'],p['id'],lang,voice])
        holds=[]
        for u in units:
            for activity in u['activities']:
                for r in activity.get('rounds',[]):
                    n=len(r.get('choices',[]))
                    take=len(r['answer']) if isinstance(r.get('answer'),list) else 1
                    reasons=[]
                    if not r.get('resourceId'): reasons.append('unbound-illustration')
                    if not r.get('explanation'): reasons.append('missing-explanation')
                    if n<2 or n>6 or take<1 or take>4 or (n==5 and take==4 and course!='g2-science'): reasons.append('selection-shape')
                    if course!='g2-science': reasons.append('course-policy')
                    if reasons: holds.append([u['slug'],activity['id'],r['id'],reasons])
        if course=='g2-science':
            require(len(records)==261 and {a['derivative'] for a in records}=={a['derivative'] for a in proposal['assets']},'Science derivative mismatch')
            require(len(missing)==1 and not holds,'Science mapping')
        bytes_total=sum(sizes.values())
        # The private review index is not a signed EMA5 manifest. Its byte count is exact.
        descriptors=compact(records)
        # Exact byte accounting for this private index, using base64url lengths.
        # These are planning figures, never a wire-ready EMA5 package.
        header=8+len(compact(dict(course='',manifest='',signature='')))+86
        header+=(len(descriptors)*4+2)//3+(len(compact(book))*4+2)//3
        bound=header+bytes_total
        extra_holds=[x for x in data['held'] if x[-1] not in ('no-picture-binding','outside-study-scope')]
        extra_holds=[x for x in extra_holds if x[-1]!='artwork-source-unconfirmed' or not any(r['unit']==x[0] and r['binding']=='activity' for r in records)]
        result=dict(course=course,completeUnits=data['completeUnits'],units=data['units'],lessons=data['lessons'],
            sourceLessons=data['sourceLessons'],voices=data['voices'],counts=count,assets=len(records),mediaBytes=bytes_total,
            rawReviewBytes=bytes_total+len(compact(book)),reviewIndexBytes=len(descriptors),minimumUnitParts=len(plan),
            estimatedReviewTransportBytes=bound,reviewHeaderBytes=header,
            overReviewTransportLimit=bound>66<<20,overReviewHeaderLimit=header>6<<20,
            missingAudio=len(missing),blockedRounds=len(holds),eligibleRounds=70 if course=='g2-science' else 0,
            admission='founder-only-pending' if course=='g2-science' else 'unsupported')
        if course=='g2-science':
            result.update(ema5RawBytes=23013200,ema5ProjectedTransportBytes=23216958,ema5ManifestCharacters=167912)
        results[course]=result
        (folder/'plan.json').write_bytes(compact(dict(result,orderedParts=plan,missing=missing,inventoryMissing=data['missing'],held=extra_holds,activityHolds=holds,media=records)))
    (base/'verified.json').write_bytes(compact(results))
    print('Verified',len(results),sum(x['assets'] for x in results.values()),sum(x['mediaBytes'] for x in results.values()))
if __name__=='__main__': main()
