import hashlib,json,pathlib
P=pathlib.Path
root=P('output/local')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
units=json.load(open(root/'unified-classroom/import.json'))['units']
rows=[]
for g,s,n in [(2,'pakistan-studies',8),(3,'pakistan-studies',8),(6,'pakistan-studies',11),(6,'science',12),(1,'mathematics',13)]:
 course=f'g{g}-{s}'
 manifests=sorted(root.glob('urdu-'+course.replace('g1-mathematics','g1-maths')+'-*/manifest.json'))
 assert len(manifests)==n
 for p in manifests:
  m=json.load(open(p))
  u,=[u for u in units if u['grade']==g and u['subject']==s and u['slug']==m['unit']]
  for j,l in enumerate(u['lessons']):
   r=m['lessons'][j]
   assert r['id']==(l.get('id') or f'lesson-{j+1}') and r['source']==hashlib.sha256(l['body']['en'].encode()).hexdigest()
  assert len(u['lessons'])==len(m['lessons'])
  files={}
  for k in ['notes']+[f'homework-{i}' for i in range(1,8)]:
   f=p.parent/(k+'.pdf')
   assert sha(f)==m['files'][k]['sha256']
   files[str(f)]=sha(f)
  reason=m.get('review','H1' if g==1 else 'course specialist hold')
  q='Do the Urdu examples and diagrams match the source and avoid unsafe instructions or personal disclosures? Cite a safety guideline and page.' if s=='science' else 'Is this written material isolated from retired assessments and progression? Supply a signed security audit of routes and package contents.' if g==1 else 'Are names, boundaries, dates and cultural descriptions accurate and neutral? Cite the relevant dated atlas, historical or curriculum reference and page.'
  if 'religious' in reason:q='Are religious terms, events and customs accurately and respectfully described? Cite the exact source and page for each disputed phrase.'
  rows.append(dict(course=course,unit=m['unit'],lessons=m['lessons'],manifest=sha(p),files=files,hold=reason,question=q))
assert len({h for r in rows for h in r['files'].values()})==416
with open(root/'urdu-independent-review.json','x') as f:json.dump(dict(owner='Abdullah approved written PDFs only',required='Independent reviewer identity, qualification, date, decision, exact digest scope, page evidence and corrections',units=rows),f,indent=2)
print(len(rows))
