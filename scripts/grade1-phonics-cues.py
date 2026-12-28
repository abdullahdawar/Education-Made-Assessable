"""Private listening annotations. Never send markup to a speech engine."""
import hashlib
import json
from pathlib import Path
import sys
import unittest

SOURCE = '7a8dd806c66f3f60d752a1158946c93afd500fbe4992249a3193cddb116fe59c'
KEY = [1,'english','english-01','lesson-1','en']
CUES = {
    'A a · B b · C c · D d · E e · F f · G g': [('A','name','eɪ'),('B','name','biː')],
    'A cat sat.': [('A','article','ə'),('cat','example',None)],
    'A cat ran.': [('A','article','ə')],
    'In “A cat sat,” learn A before reading the sentence.': [('A','article','ə'),('A','name','eɪ')],
    'In map, m, a and p spell three sounds.': [('map','example',None),('m','sound','m'),('a','sound','æ'),('p','sound','p')],
    'Blend the sounds to read the word.': [('Blend the sounds to read the word.','child-response',None)],
    'Ask the child to say cap slowly, then write the letters for its sounds.': [('cap','example',None),('then write the letters for its sounds.','child-response',None)],
}
def mark(sentence):
    cursor=0
    spans=[]
    for word,role,phoneme in CUES.get(sentence,()):
        start=sentence.index(word,cursor)
        cursor=start+len(word)
        spans.append(dict(start=start,end=cursor,role=role,target=phoneme))
    return spans

class TestCues(unittest.TestCase):
    def test_article_and_name(self):
        s='In “A cat sat,” learn A before reading the sentence.'
        self.assertEqual([(s[x['start']:x['end']],x['role']) for x in mark(s)],[('A','article'),('A','name')])
    def test_blend(self):
        s='In map, m, a and p spell three sounds.'
        self.assertEqual([x['target'] for x in mark(s)[1:]],['m','æ','p'])
    def test_science(self):
        self.assertEqual(mark('The moving ruler vibrates and produces sound.'),[])

if __name__=='__main__':
    if sys.argv[1:]==['--test']:
        unittest.main(argv=[sys.argv[0]])
    rows=json.loads(Path(sys.argv[1]).read_bytes())['rows']
    tracks=[r for r in rows if r['key']==KEY]
    assert sorted(r['voice'] for r in tracks)==['adam','bella']
    assert all(r['source']==SOURCE for r in tracks)
    assert tracks[0]['sentences']==tracks[1]['sentences']
    sentences=[s['text'] for s in tracks[0]['sentences']]
    assert all(sentences.count(s)==1 for s in CUES)
    result=dict(key=KEY,source=SOURCE,originals={r['voice']:r['audio'] for r in tracks},
                status='private-listening-only',pashto='native-review-required-no-phoneme-transfer',
                cues=[dict(sentence=s,spans=mark(s)) for s in sentences if mark(s)])
    data=json.dumps(result,ensure_ascii=False).encode()
    with open(sys.argv[2],'xb') as f:
        f.write(data)
    print(hashlib.sha256(data).hexdigest())
