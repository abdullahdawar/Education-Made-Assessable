from pathlib import Path
import sys,json,hashlib,subprocess,wave,array
root=Path(sys.argv[1])
sys.path[:0]=['scripts',str(root/'narration')]
from omnivoice import OmniVoice, SETTINGS, checked_pcm, WEIGHTS,prepare
lab=Path.cwd()
ps=OmniVoice(lab)
out=lab/'pashto-context'
out.mkdir(mode=0o700)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
ledger=root/'output/local/context-review.json'
assert sha(ledger)=='655422d34b139a884cd2374bde27e92086e1bbb6de443dab571dbbfe5eeacf01'
rows=json.loads(ledger.read_bytes())
manifest=[]
for g,(unit,lesson,i,pause) in enumerate([
 ('animal-features','compare',0,0),
 ('animal-groups-and-life-cycles','topic-2',1,0),
 ('earth-structure-and-crust-movement','count-and-check-a-pattern',2,3),
 ('adaptations-and-diet','habitat-features',0,0),
 ('blocks-and-subroutines','lesson-1',1,2)],2):
 r,=[r for r in rows if r['key'][0]==g and r['key'][2:]==[unit,lesson,'ps']]
 assert r['voice']=='omnivoice-pbu-review'
 text=r['sentences'][i]['text']
 spoken=prepare(text)
 path=out/f'{g}.wav'
 subprocess.run([ps.root/'build/omnivoice-tts','--model',ps.model,'--codec',ps.codec,'--device','CPU','--lang',SETTINGS['language'],'--seed','721','--steps','32','-o',path],input=spoken,text=True,capture_output=True,check=True,timeout=180)
 pcm=checked_pcm(path)
 if pause:
  with wave.open(str(path),'wb') as w:
   w.setparams((1,2,24000,0,'NONE',''))
   w.writeframes(pcm+bytes(48000*pause))
 a=array.array('h',checked_pcm(path))
 peak=max(map(abs,a))
 assert peak<32767
 subprocess.run(['afplay','-v','0',path],check=True)
 manifest.append(dict(key=r['key'],source=r['source'],original=r['audio'],text=text,spoken=spoken,settings=SETTINGS,weights=WEIGHTS[1],pause=pause,peak=peak,seconds=len(a)/24000,sha256=sha(path)))
 (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
 print(g,len(a)/24000,peak,flush=True)
