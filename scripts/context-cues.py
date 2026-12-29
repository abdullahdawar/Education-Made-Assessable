"""Private listening candidates. Offsets are Unicode code points within sentences."""
import hashlib
import json
from pathlib import Path
import sys
import unittest

PASSAGE = 'In jam, giant and bridge, different spellings represent the sound at the start of jam.'

def classify(sentence, subject, language):
    text = sentence['text']
    tags = sentence['tags']
    cues = []
    if text == PASSAGE and subject == 'english' and language == 'en':
        for word, spelling in [('jam','j'), ('giant','g'), ('bridge','dge')]:
            start = text.index(word) + word.index(spelling)
            cues.append([start, start+len(spelling), 'spelling-in-word'])
        cues.append([text.rindex('jam'),len(text)-1,'sound-example-review'])
    elif 'sound-context-review' in tags:
        cues.append([0,len(text),'physical-sound-review' if subject=='science' else 'context-review'])
    for tag in ('letter-name-review','read-aloud-review','response-review'):
        if tag in tags:
            cues.append([0,len(text),tag])
    return cues

class Checks(unittest.TestCase):
    def test_spelling(self):
        spans = classify(dict(text=PASSAGE,tags=[]),'english','en')
        self.assertEqual([PASSAGE[a:b] for a,b,_ in spans],['j','g','dge','jam'])
    def test_science(self):
        self.assertEqual(classify(dict(text='Sound.',tags=['sound-context-review']),'science','ps')[0][2],'physical-sound-review')

if __name__ == '__main__':
    if sys.argv[1:] == ['--test']:
        unittest.main(argv=[sys.argv[0]])
    data = Path('output/local/role-review.json').read_bytes()
    assert hashlib.sha256(data).hexdigest() == 'f938e2d4b82eb9b77392c31cb4571f8c0b86715d8c4a367d2690e7ec4d5da4fb'
    rows = json.loads(data)['rows']
    for row in rows:
        grade,subject,unit,lesson,language = row['key']
        row['review'] = 'native-peshawari' if language=='ps' else 'english'
        for s in row['sentences']:
            s['cues'] = classify(s,subject,language)
    assert len(rows)==1748
    with open('output/local/context-review.json','x') as f:
        json.dump(rows,f,ensure_ascii=False)
