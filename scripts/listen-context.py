import json,hashlib,sys,html
from pathlib import Path
root=Path(sys.argv[1])/'output/local/unified-classroom'
tracks={x['audioHash']:root/x['path'] for x in json.load(open(root/'narration-inventory.json'))['tracks']}
page='<meta charset=utf-8><title>Listening review</title><h1>Private listening review</h1><p>Original full lesson, then candidate. Check stress, wording and response time. Native Pashto review pending.</p>'
def player(p,h):
 assert hashlib.sha256(p.read_bytes()).hexdigest()==h
 return '<audio controls preload="none" src="'+p.resolve().as_uri()+'"></audio>'
for folder in ['phonics-quality-28-v2','source-comparison','pashto-context']:
 for x in json.load(open(folder+'/manifest.json')):
  if folder.startswith('phonics'):
   if x['name']=='Peshawari':continue
   page+='<h2>Earlier Grade 1 alphabet trial · '+x['name']+'</h2>'+player(Path(folder,x['name']+'.wav'),x['sha256'])
   continue
  g,_,u,l,lang=x['key']
  if lang=='en' and g!=3:continue
  name=str(g) if folder=='pashto-context' else str(g)+'-'+('omnivoice-pbu' if lang=='ps' else x['voice'].split('_')[-1])
  page+=f'<h2>Grade {g} · {u} · {x.get("voice","OmniVoice")}</h2><p dir="auto">'+html.escape(x['text'])+'</p>'+player(tracks[x['original']],x['original'])+player(Path(folder,name+'.wav'),x['sha256'])
with open('listen-context.html','x') as f:f.write(page)
