"""Produce review fingerprints only. Run after urdu-summary.py on the same inventory."""
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import sys


def sha(data):
    return hashlib.sha256(data).hexdigest()


inventory = Path(sys.argv[1])
base = Path(sys.argv[2]) / 'output/local/ema-templates'
ledger = (inventory / 'pages').read_bytes()
index = (base / 'index.invalid.json').read_bytes()
assert sha(ledger) == '2fe3d3f59850dec1b0953e5911a116c21be3581fa756d38a8539772187889a2c'
assert sha(index) == '971b863ef822864f167dcc5f4dc461fac214e234a58d40ab3a0b63c4d2624b8b'
pages = defaultdict(list)
for line in ledger.decode().splitlines():
    original, page = line.split(' ', 1)
    pages[original].append(page)

rows = json.loads((inventory / 'rows').read_bytes())
tested = {'g1-science', 'g1-pakistan-studies', 'g1-urdu', 'g2-science', 'g4-mathematics'}
result = []
for entry in json.loads(index)['entries']:
    course = entry['course']
    drafts = [r for r in rows if r['kind'] == 'draft' and r['course'] == course]
    if not drafts or course in tested:
        continue
    book = (base / course / 'course.json').read_bytes()
    assert sha(book) == entry['book']
    assert sha((base / course / 'manifest.invalid.json').read_bytes()) == entry['manifest']
    units = json.loads(book)['units']
    assert [r['unit'] for r in drafts] == [u['id'] for u in units for _ in range(8)]
    bindings = []
    for row in drafts:
        digest = row['sha']
        assert sha(Path(row['path']).read_bytes()) == digest and pages[digest]
        bindings.append([row['unit'], row['manifest'], digest, pages[digest]])
    result.append(dict(
        course=course, template=entry['manifest'], book=entry['book'],
        unsignedInputs=sha(json.dumps(bindings, separators=(',', ':')).encode()),
        documents=len(bindings), pages=sum(len(x[-1]) for x in bindings),
        review=sorted({r['status'] for r in drafts}),
    ))
assert len(result) == 17 and sum(x['pages'] for x in result) == 1942
print(json.dumps(result, indent=2))
