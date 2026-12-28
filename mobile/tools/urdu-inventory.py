"""Collect current private written inputs. Never traverse prior or held directories."""
import sys,json,hashlib,pathlib
P=pathlib.Path
base=P(sys.argv[1])/'output/local'
live=base/'unified-classroom'
def read(p):return json.loads(p.read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
manifests={}
for path in sorted(base.glob('urdu-*/manifest.json')):
 if path.parent.name.endswith(('-earlier','-first')):continue
 m=read(path)
 k=m['course'],m['unit']
 assert k not in manifests,k
 manifests[k]=path
rows=[]
def add(c,u,kind,path,pages=0):
 assert path.is_file()
 rows.append(dict(course=c,unit=u,kind=kind,path=str(path),sha=sha(path),bytes=path.stat().st_size,pages=pages))
for u in read(live/'import.json')['units']:
 c='g%d-%s'%(u['grade'],u['subject'])
 if u['subject'] in ('english','islamiyat'):continue
 k=c,u['slug']
 for r in u['resources']:
  if r.get('language')=='ur' and r['kind'] in ('homework','notes'):add(*k,'existing',live/r['path'])
 if u['subject']=='urdu' and u['grade']!=1:continue
 path=manifests.pop(k)
 m=read(path)
 assert m['status'] in ('private-review','private-review-H1-held')
 resources={r['path'] for r in u['resources']}
 refs={r['path']:r['sha256'] for r in m['resources']} if 'resources' in m else dict(m['sources'])
 assert set(refs)<=resources,k
 assert all(sha(live/p)==h for p,h in refs.items()),k
 for name in ['written','notes']+['homework-'+str(i) for i in range(1,8)]:
  entry=m['files'][name]
  f=path.parent/(name+('.json' if name=='written' else '.pdf'))
  assert sha(f)==(entry if isinstance(entry,str) else entry['sha256']),f
  if name!='written':
   add(*k,'draft',f,0 if isinstance(entry,str) else entry['pages'])
   rows[-1].update(manifest=sha(path),status=m.get('review') or m['status'])
assert not manifests,manifests
assert len(rows)==2048 and sum(r['kind']=='draft' for r in rows)==1680
json.dump(rows,sys.stdout)
