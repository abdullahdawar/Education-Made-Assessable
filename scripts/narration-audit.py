"""Private six-track review. Decode with macOS afconvert, never modify source."""
import json, hashlib, math, os, pathlib, subprocess, wave, array, sys
P=pathlib.Path
def sha(b): return hashlib.sha256(b).hexdigest()
def analyze(samples):
    step=240
    quiet=[sum(n*n for n in samples[i:i+step])<step*104**2 for i in range(0,len(samples),step)]
    pauses=[]
    start=None
    for i,q in enumerate(quiet+[False]):
        if q and start is None: start=i
        if not q and start is not None:
            if i-start>=25: pauses.append((start*step,min(i*step,len(samples))))
            start=None
    rms=math.sqrt(sum(n*n for n in samples)/len(samples))
    peak=max(map(abs,samples))
    return dict(seconds=round(len(samples)/24000,3),rmsDbfs=round(20*math.log10(rms/32768),2),
        peakDbfs=round(20*math.log10(peak/32768),2),fullScale=sum(abs(n)>=32767 for n in samples),
        pauses=[round((b-a)/24000,2) for a,b in pauses],quietPct=round(100*sum(quiet)/len(quiet),2)),pauses

def main():
    os.umask(0o077)
    dest=P(sys.argv[1])
    dest.mkdir(mode=0o700)
    root=P('output/local/unified-classroom')
    manifest=json.loads((root/'narration-manifest.json').read_bytes())
    units=json.loads((root/'import.json').read_bytes())['units']
    report=[]
    for unit,section in [('animal-features','compare'),('blocks-and-subroutines','lesson-1')]:
        u=next(x for x in units if x['slug']==unit)
        tracks=[x for x in manifest if x['Unit']==unit and x['Section']==section]
        assert len(tracks)==3
        for x in tracks:
            name=unit+'-'+x['Narrator'].split('-')[0]
            src=root/x['Path']
            assert sha(src.read_bytes())==x['AudioHash']
            assert sum(sha(l['body'][x['Language']].encode())==x['SourceHash'] for l in u['lessons'])==1
            path=dest/(name+'-original.wav')
            subprocess.run(['afconvert','-f','WAVE','-d','LEI16',str(src),str(path)],check=True)
            with wave.open(str(path)) as w:
                assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(24000,1,2)
                samples=array.array('h',w.readframes(w.getnframes()))
            metrics,pauses=analyze(samples)
            record=dict(name=name,model=x['ModelVersion'],source=x['SourceHash'],audio=x['AudioHash'],
                        speed=x['Settings'].get('speed'),metrics=metrics)
            if name=='animal-features-bella':
                alt=samples[:]
                for a,b in reversed(pauses):
                    # Keep short natural gaps, long thinking pauses and both edges.
                    if a and b<len(samples) and 12000<=b-a<=24000:
                        del alt[a+4800:b-4800]
                if len(alt)!=len(samples):
                    with wave.open(str(dest/(name+'-pause-study.wav')),'wb') as w:
                        w.setparams((1,2,24000,0,'NONE','not compressed'))
                        w.writeframes(alt.tobytes())
                    record['alternative']=analyze(alt)[0]
            report.append(record)
            print(name,metrics,record.get('alternative',{}))
    (dest/'metrics.json').write_text(json.dumps(report,indent=2))
if __name__=='__main__': main()
