"""Report the measured full-color page payload, excluding signed header overhead."""
from pathlib import Path
import sys,collections,json,hashlib
d=Path(sys.argv[1])
base=Path(sys.argv[2])/'output/local/ema-templates'
rows=json.loads((d/'rows').read_text())
assert len(rows)==len({r['sha'] for r in rows})==2048
pages=collections.defaultdict(list)
for line in (d/'pages').read_text().splitlines():
 src,n,size,h=line.split()
 assert int(n)==len(pages[src])+1 and len(bytes.fromhex(h))==32
 pages[src].append((int(size),h))
assert len(pages)==len(rows)
assert set((d/'subpages').read_text().splitlines())<=set((d/'pages').read_text().splitlines())
groups=collections.defaultdict(list)
for r in rows:
 g=pages[r['sha']]
 assert g and (not r['pages'] or len(g)==r['pages'])
 groups[r['kind'],r['course']].append(r)
for kind in ['draft','existing']:
 print('### '+kind.title()+' PDFs\n')
 print('| Course | Units | PDFs | Pages | PDF bytes | PNG bytes | Largest unit bytes | Base assets | Gate |')
 print('|---|---:|---:|---:|---:|---:|---:|---:|---|')
 totals=[0]*5
 for (k,c),rs in sorted(groups.items()):
  if kind!=k:continue
  counts=collections.Counter()
  for r in rs:counts[r['unit']]+=sum(n for n,h in pages[r['sha']])
  v=[len(counts),len(rs),sum(len(pages[r['sha']]) for r in rs),sum(r['bytes'] for r in rs),sum(counts.values())]
  assert v[1]==8*v[0]
  totals=[x+y for x,y in zip(totals,v)]
  gates=sorted({r.get('status','existing') for r in rs}-{'private-review'})
  if c=='g1-urdu':gates.append('19 gaps')
  if c in ('g2-science','g4-mathematics'):gates.append('simulator')
  files=json.loads((base/c/'manifest.invalid.json').read_text())['files']
  n=len(files)-1
  if kind=='existing':
   assert all(any(f.get('unit')==r['unit'] and f.get('original')==r['sha'] and f.get('locale')=='ur' for f in files) for r in rs)
  else:
   units={u['id']:u for u in json.loads((base/c/'course.json').read_text())['units']}
   for row in rs[::8]:
    folder=Path(row['path']).parent
    m=json.loads((folder/'manifest.json').read_text())
    w=json.loads((folder/'written.json').read_text())
    pages0=units[row['unit']]['pages']
    if c=='g1-urdu':continue
    if c=='g1-science' and row['unit']=='science-01':
     gates.append('pilot mapping')
     continue
    assert len(m['lessons'])==len(pages0)
    assert all(l['id']==page['id'] and l['source']==page['hashes']['en'] for l,page in zip(m['lessons'],pages0))
    if any(not isinstance(l,dict) or l.get('id')!=page['id'] for l,page in zip(w['lessons'],pages0)) and 'written ID mapping' not in gates:gates.append('written ID mapping')

  print('|',' | '.join(map(str,[c,*v,max(counts.values()),n,', '.join(gates) or 'review'])),'|')
 print('|Total|','|'.join(map(str,totals)),'| | | |\n')
print('Maximum page bytes',max(n for g in pages.values() for n,h in g))
print('Ordered PDF and page digest ledger SHA-256',hashlib.sha256((d/'pages').read_bytes()).hexdigest())
