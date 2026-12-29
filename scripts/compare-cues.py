import json,sys,hashlib,subprocess,wave
from pathlib import Path
import numpy as np
lab=Path.cwd()
root=Path(sys.argv[1])
sys.path[:0]=[str(lab/'scripts'),str(root/'narration')]
from narrate import KokoroProvider
from omnivoice import OmniVoice,checked_pcm
from peshawari import prepare
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
out=lab/'source-comparison'
out.mkdir(mode=0o700)
rows=json.loads((root/'output/local/context-review.json').read_bytes())
engine=KokoroProvider('fp32')
assert [sha(p) for p in engine.assets('fp32')]==['7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5','bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d']
units=['science-01','compose-edit','hear-decode-check-words','book-groups-and-revision','balanced-arguments','argument-and-listening']
lessons=['lesson-1','practice','choose-the-spelling','chair-listen-and-build','claims-and-reasons','read-and-notice']
manifest=[]
for r in rows:
 g,sub,u,l,lang=r['key']
 if (u,l)!=(units[g-1],lessons[g-1]) or (g==1 and lang!='ps'):continue
 text=r['sentences'][0]['text']
 name=f"{g}-{r['voice']}"
 path=out/(name+'.wav')
 if lang=='en':
  voice={'bella':'af_bella','adam':'am_adam'}[r['voice']]
  tokens=engine.model.tokenizer.phonemize(text,'en-us')
  a,rate=engine.model.create(tokens,voice=voice,speed=.9,lang='en-us',is_phonemes=True,trim=True)
  assert rate==24000 and np.isfinite(a).all()
  pause={2:2,4:1}.get(g,0)
  a=np.pad(a,(0,24000*pause))
  pcm=np.rint(a*32767).astype('<i2')
  with wave.open(str(path),'wb') as w:
   w.setparams((1,2,24000,0,'NONE',''))
   w.writeframes(pcm.tobytes())
 else:
  ps=OmniVoice(lab)
  voice='Northern Pashto'
  tokens=prepare(text)
  subprocess.run([ps.root/'build/omnivoice-tts','--model',ps.model,'--codec',ps.codec,'--device','CPU','--lang',voice,'--seed','721','--steps','32','-o',path],input=tokens,text=True,capture_output=True,check=True,timeout=180)
  pcm=np.frombuffer(checked_pcm(path),dtype='<i2')
  pause=0
 peak=int(np.max(abs(pcm.astype(int))))
 assert 0<peak<32767
 subprocess.run(['afplay','-v','0',path],check=True)
 manifest.append(dict(key=r['key'],source=r['source'],original=r['audio'],text=text,voice=voice,tokens=tokens,pause=pause,seconds=len(pcm)/24000,peak=peak,sha256=sha(path)))
 (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
 print(name,len(pcm)/24000,peak,flush=True)
assert len(manifest)==11
