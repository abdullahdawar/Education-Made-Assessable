"""Read-only local narration review. No rendering or changes to classroom data."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

root = Path('output/local/unified-classroom')
lab = Path(sys.argv[1])
def digest(data):
    return sha256(data).hexdigest()

def roles(text, lang):
    result = []
    for sentence in re.split(r'(?<=[.!?؟۔])\s+|\n+', text):
        if not sentence.strip():
            continue
        tags = []
        if lang == 'en':
            if re.search(r'\bletter names?\b|\bletters? have names|\b[A-Z] [a-z] ·', sentence):
                tags.append('letter-name-review')
            if re.search(r'\b(?:phonemes?|sounds?|blend|spells?|rhyme)\b', sentence, re.I):
                tags.append('sound-context-review')
            if re.search(r'\b(?:read aloud|read the|say aloud|listen to|read aloud)\b', sentence, re.I):
                tags.append('read-aloud-review')
            if '?' in sentence or re.search(r'\b(?:tell|explain|ask|say|draw|write|choose|point|try|compare|predict|show|answer|name|describe)\b', sentence, re.I):
                tags.append('response-review')
        else:
            if re.search('توری|توري|تورو|حرف',sentence):
                tags.append('letter-name-review')
            if re.search('غږ|اواز|آواز',sentence):
                tags.append('sound-context-review')
            if re.search('ولول|واور|لوستل',sentence):
                tags.append('read-aloud-review')
            if re.search('؟|ووای|وواي|وښای|ولیک|تشریح|وټاک|جوړ کړ|پرتله کړ',sentence):
                tags.append('response-review')
        result.append(dict(text=sentence,tags=tags or ['prose'],clauseHints=[m.end() for m in re.finditer('[,،;؛:]',sentence)]))
    return result

inventory = json.loads((root/'narration-inventory.json').read_bytes())
sources={}
for u in json.loads((root/'import.json').read_bytes())['units']:
    for i,l in enumerate(u['lessons'],1):
        key=l.get('id') or f'lesson-{i}'
        for id,body in [(key+'/'+s['id'],s['body']) for s in l.get('sections',[])] or [(key,l['body'])]:
            for lang in ['en','ps']:
                if body.get(lang):
                    sources[u['grade'],u['subject'],u['slug'],id,lang]=body[lang]
rows=[]
counts=Counter()
for t in inventory['tracks']:
    if t['language'] not in ('en','ps'):
        continue
    key=tuple(t[k] for k in ('grade','subject','unit','lesson','language'))
    text=sources[key]
    assert digest(text.encode())==t['sourceHash']
    audio=root/t['path']
    assert audio.is_relative_to(root/'audio') and digest(audio.read_bytes())==t['audioHash']
    counts[key[0],t['voice']]+=1
    rows.append(dict(key=key,voice=t['voice'],source=t['sourceHash'],audio=t['audioHash'],sentences=roles(text,key[-1])))
gaps=[t for t in inventory['englishVoiceGaps']+inventory['missing'] if t['language'] in ('en','ps')]
for t in gaps:
    key=tuple(t[k] for k in ('grade','subject','unit','lesson','language'))
    assert digest(sources[key].encode())==t['sourceHash']
samples=json.loads((lab/'manifest.json').read_bytes())
for s in samples:
    assert digest((lab/(s['name']+'.wav')).read_bytes())==s['sha256']
    print(s['name'],round(s['seconds'],3),round(s['peak'],3),s['pauses'])
    if s['name'] in ('Bella','Adam'):
        assert [r for r in s['roles'] if r[0] in ('name','sound')]==[['name','A'],['sound','æ'],['name','B'],['sound','b']]
print(len(rows),sorted(counts.items()))
print(Counter((t['language'],t['status']) for t in gaps))
for grade in range(1,7):
    for lang in ('en','ps'):
        subset=[r for r in rows if r['key'][0]==grade and r['key'][-1]==lang]
        print(grade,lang,Counter(tag for r in subset for s in r['sentences'] for tag in s['tags']))
        for r in subset:
            if any('sound-context-review' in s['tags'] for s in r['sentences']):
                print(r['key'][1:4])
                break
with open(sys.argv[2],'x',encoding='utf8') as f:
    json.dump(dict(rows=rows,gaps=gaps,samples=samples),f,ensure_ascii=False)
