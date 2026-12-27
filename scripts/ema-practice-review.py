"""Source-only local practice candidates. Do not alter the founder batch or enroll learners."""
import collections, json, os, pathlib, hashlib
P=pathlib.Path
def read(path): return json.loads(P(path).read_bytes())
def sha(value): return hashlib.sha256(json.dumps(value,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def require(ok,reason):
    if not ok: raise ValueError(reason)
def main():
    os.umask(0o077)
    root=P('output/local/ema-batch')
    source=read(root.parent/'unified-classroom/import.json')['units']
    scope=read(root/'verified.json')
    safe=read('docs/grade-1-h1-stream-b-safe-inventory.json')['units']
    safe_ids={(u['courseId'].replace('grade-1/','g1-'),u['unitId'],x['id']) for u in safe for x in u['practiceActivities']}
    totals=collections.Counter()
    courses={}
    authored={}
    for u in source:
        course=f"g{u['grade']}-{u['subject']}"
        if course not in scope or course=='g2-science': continue
        slug=u['slug']
        grade=u['grade']
        if course not in courses:
            courses[course]=dict(plain=[],pictured=[],holds=[],specialized=[])
            if grade>1:
                src=read(f"curriculum/grade-{grade}-v2/{u['subject']}.json")['units']
                authored[course]={v['slug']:v['activities'] for v in src}
        if grade>1: require(u['activities']==authored[course][slug],f'activity mismatch {course} {slug}')
        dest=courses[course]
        plan=read(root/course/'plan.json')
        pic={x['resourceId']:x['original'] for x in plan['media'] if x['unit']==slug and x['binding']=='activity'}
        entry=next(x for x in read(root/course/'reading.json')['units'] if x['id']==slug)
        langs={'en'} if u['subject']=='english' else {'ur'} if u['subject']=='urdu' else {'en','ps'}
        for act in u['activities']:
            if grade==1: require((course,slug,act['id']) in safe_ids,'not a public practice activity')
            if 'rounds' not in act:
                dest['specialized'].append([slug,act['id'],act['type']])
                totals['specialized']+=1
                continue
            for r in act['rounds']:
                total=dict(unit=slug,activity=act['id'],id=r['id'],source=sha(r))
                totals['rounds']+=1
                illustrated=bool(r.get('resourceId'))
                totals['pictured' if illustrated else 'plain']+=1
                if 'answer' not in r:
                    total['reasons']=['program-engine-required']
                    dest['holds'].append(total)
                    totals['held']+=1
                    totals['program']+=1
                    continue
                choices=r['choices']
                keys=[c['id'] for c in choices]
                answer=r['answer'] if isinstance(r['answer'],list) else [r['answer']]
                n,t=len(keys),len(answer)
                reasons=[]
                if not r.get('explanation'):
                    totals['missingExplanation']+=1
                    reasons.append('missing-explanation')
                if n<2 or n>6 or t<1 or t>4 or (n==5 and t==4):
                    totals['shape']+=1
                    if (course,slug,r['id'],n,t) not in {
                        ('g2-urdu','urdu2-joining','round-5',6,5),
                        ('g2-urdu','urdu2-joining','round-7',7,5),
                        ('g2-urdu','urdu2-punctuation','round-5',7,5)}:
                        reasons.append('unsupported-shape')
                    else:
                        total['readerException']='g2-urdu-five-pick'
                    total.update(tiles=n,take=t)
                if len(set(keys))!=n or not all(a in keys for a in answer):
                    reasons.append('unresolved-choice')
                if len(entry['pages'])!=len(u['lessons']) or any(set(p['body'])!=langs for p in entry['pages']):
                    reasons.append('incomplete-unit')
                fields=[r['hint'],r['prompt'],r.get('explanation',{})]+[c['label'] for c in choices]
                if any(set(f)!=langs or not all(isinstance(s,str) and s.strip() for s in f.values()) for f in fields if f):
                    reasons.append('locale-policy')
                if illustrated:
                    total.update(resourceId=r['resourceId'],original=pic.get(r['resourceId']))
                    if not total['original']: reasons.append('unverified-picture')
                if reasons:
                    total['reasons']=reasons
                    dest['holds'].append(total)
                    totals['held']+=1
                    continue
                row=dict(id=r['id'],prompt=r['prompt'],hint=r['hint'],explain=r['explanation'],
                         tiles=[c['label'] for c in choices],take=t,solution=[keys.index(a) for a in answer])
                if illustrated: row['resourceId']=r['resourceId']
                total['row']=row
                dest['pictured' if illustrated else 'plain'].append(total)
                totals['candidatePicture' if illustrated else 'candidatePlain']+=1
    require(totals['rounds']==1914,'round inventory')
    path=root/'practice-review.json'
    path.write_text(json.dumps(dict(status='review-only',totals=totals,courses=courses),ensure_ascii=False,separators=(',',':')))
    print(totals)
    for k,v in courses.items():
        if v['plain'] or v['pictured']: print(k,len(v['plain']),len(v['pictured']))
if __name__=='__main__': main()
