"""Offline counts. Only learner-facing fields and aggregate assessment metadata."""
import json, pathlib, re, subprocess, tempfile, collections
P=pathlib.Path
root=P('output/local/unified-classroom')
def read(p): return json.loads(p.read_bytes())
def ur(value):
    return isinstance(value,dict) and bool(re.search('[\u0600-\u06ff]',str(value.get('ur',''))))
def choice(value):
    return ur(value) or isinstance(value,dict) and value.get('ur')=='!'
def check_pdfs(paths):
    # PDFKit text and page raster probes, no copied content or persisted images.
    src=r'''
import PDFKit
import AppKit
while let path=readLine(){
 guard let doc=PDFDocument(url:URL(fileURLWithPath:path)),doc.pageCount>0 else {print("0 0");continue}
 var seen=false,ok=true
 for i in 0..<doc.pageCount {
   guard let page=doc.page(at:i) else {ok=false;continue}
   let text=page.string ?? ""
   if text.unicodeScalars.contains(where: { (0x600...0x6ff).contains($0.value) || (0xfb50...0xfdff).contains($0.value) || (0xfe70...0xfefc).contains($0.value) }) {seen=true}
   let image=page.thumbnail(of:NSSize(width:180,height:240),for:.mediaBox)
   if image.tiffRepresentation == nil {ok=false}
 }
 print(ok ? 1:0,seen ? 1:0)
}
'''
    with tempfile.TemporaryDirectory() as d:
        swift=P(d)/'probe.swift'
        swift.write_text(src)
        result=subprocess.run(['swift',str(swift)],input=''.join(str(p.resolve())+'\n' for p in paths),text=True,capture_output=True,check=True)
    return dict(zip(paths,[tuple(map(int,line.split())) for line in result.stdout.splitlines()],strict=True))
def main():
    catalog=read(P('docs/grades-1-6-curriculum-inventory.json'))
    courses={(g['grade'],c['subject']):c for g in catalog['grades'] for c in g['courses']}
    groups=collections.defaultdict(list)
    for u in read(root/'import.json')['units']: groups[u['grade'],u['subject']].append(u)
    assert set(courses)==set(groups) and len(courses)==39
    paths=[root/r['path'] for us in groups.values() for u in us for r in u['resources'] if r.get('language')=='ur' and r['kind'] in ('notes','homework')]
    assert len(set(paths))==len(paths)
    probes=check_pdfs(paths)
    print('grade subject units titles lessons labels objectives activityTitles instructions rounds prompts choices complete notes homework forms papers')
    for key,c in sorted(courses.items()):
        us=groups[key]
        lessons=[l for u in us for l in u['lessons']]
        objs=[o for u in us for o in u['objectives']]
        acts=[a for u in us for a in u['activities']]
        rounds=[r for a in acts for r in a.get('rounds',[])]
        choices=[x for r in rounds for x in r.get('choices',[])]
        assert len(us)==c['units'] and len(lessons)==c['lessons'] and len(rounds)==c['activityRounds'],key
        def count(rows,field):return f'{sum(ur(x.get(field)) for x in rows)}/{len(rows)}'
        def pdf(kind,expected):
            files=[r for u in us for r in u['resources'] if r['kind']==kind]
            assert len(files)==c[expected]
            listed=[probes[root/r['path']] for r in files if r.get('language')=='ur']
            return f'{sum(x[0] and x[1] for x in listed)}/{len(listed)}/{len(us)*(1 if kind=="notes" else 7)}'
        complete=sum(ur(r.get('prompt')) and ur(r.get('hint')) and ('explanation' not in r or ur(r['explanation'])) and all(choice(x.get('label')) for x in r.get('choices',[])) for r in rounds)
        print(*key,len(us),count(us,'label'),count(lessons,'body'),count(lessons,'label'),count(objs,'label'),count(acts,'title'),count(acts,'instructions'),len(rounds),count(rounds,'prompt'),f"{sum(choice(x.get('label')) for x in choices)}/{len(choices)}",complete,pdf('notes','notesPdfs'),pdf('homework','homeworkPdfs'),c['privateUnitForms'],c['authoredCumulativePapers'])
    print('PDF probes',len(paths),sum(x[0] for x in probes.values()),sum(x[1] for x in probes.values()))
if __name__=='__main__':main()
