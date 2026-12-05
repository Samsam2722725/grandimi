# Chaîne audio demandée : analyse RMS, resserrage des blancs, atempo, EQ/compression/loudnorm/limiteur, SFX synthétisés, mix stéréo AAC
import subprocess, json, sys, numpy as np, soundfile as sf
S='/tmp/claude-0/s/926962757214/scratchpad/au/'
SRC='/root/.claude/uploads/11b6c983-5c06-5be4-8fac-2acdbc0a4909/68aca784-ElevenLabs_2026-12-05T13_09_18_Lucas___Premium_French_Corporate_Narrator_pvc_s50_sim75_v4.mp3'
TEMPO=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
run=lambda *a: subprocess.run(['ffmpeg','-y','-loglevel','error',*a],check=True)
# 1) analyse sur wav mono 16 kHz
run('-i',SRC,'-ac','1','-ar','16000',S+'a16.wav')
x,sr=sf.read(S+'a16.wav'); win,hop=int(.025*sr),int(.010*sr)
rms=np.array([np.sqrt(np.mean(x[i:i+win]**2))+1e-12 for i in range(0,len(x)-win,hop)])
db=20*np.log10(rms); db-=np.percentile(db,98); parle=db>-34
idx=np.where(parle)[0]; deb,fin=idx[0]*hop/sr,(idx[-1]*hop+win)/sr
sil=[];i=idx[0]
while i<=idx[-1]:
    if not parle[i]:
        j=i
        while not parle[j]: j+=1
        d=(j-i)*hop/sr
        if d>=0.15: sil.append((i*hop/sr+win/sr/2, j*hop/sr+win/sr/2))
        i=j
    else: i+=1
# 2) resserrer : on garde les morceaux de parole, on remplace les silences
y,SR=sf.read(SRC) if False else (None,None)
run('-i',SRC,'-ac','1','-ar','48000',S+'a48.wav'); y,SR=sf.read(S+'a48.wav')
morceaux=[];pauses=[];t=deb
for (a,b) in sil:
    morceaux.append(y[int(t*SR):int(a*SR)]); nv=0.18 if b-a>=0.4 else 0.12
    pauses.append((round(a,2),round(b-a,3),nv)); morceaux.append(np.zeros(int(nv*SR))); t=b
morceaux.append(y[int(t*SR):int(fin*SR)])
z=np.concatenate(morceaux); sf.write(S+'resserre.wav',z,SR)
avant=len(y)/SR; apres_resserre=len(z)/SR
# 3) vitesse + 4) EQ, compression, loudnorm, limiteur
pre=(f'atempo={TEMPO},' if TEMPO!=1 else '')+'highpass=f=70,acompressor=threshold=-18dB:ratio=3:attack=10:release=150:makeup=2'
run('-i',S+'resserre.wav','-af',pre,'-ar','48000','-ac','1',S+'pre.wav')
# loudnorm en deux passes (mesure puis correction linéaire) pour tomber sur la cible
r=subprocess.run(['ffmpeg','-hide_banner','-i',S+'pre.wav','-af','loudnorm=I=-14:TP=-1:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True).stderr
m=json.loads(r[r.rindex('{'):r.rindex('}')+1])
ln=f"loudnorm=I=-14:TP=-1:LRA=9:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
run('-i',S+'pre.wav','-af',ln+',alimiter=limit=0.89','-ar','48000','-ac','1',S+'voix_traitee.wav')
def lufs(f):
    r=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
    return float(r.split('Summary:')[1].split('I:')[1].split('LUFS')[0])
for _ in range(2):  # correction de gain fixe jusqu'à -14,3 LUFS, limiteur à 0.89
    g=-14.3-lufs(S+'voix_traitee.wav')
    if abs(g)<0.1: break
    run('-i',S+'voix_traitee.wav','-af',f'volume={g:.2f}dB,alimiter=limit=0.89:level=false',S+'tmp.wav'); subprocess.run(['mv',S+'tmp.wav',S+'voix_traitee.wav'])
duree=sf.info(S+'voix_traitee.wav').duration
# 5) SFX synthétisés
run('-f','lavfi','-i',"aevalsrc='0.9*sin(2*PI*(900-700*t/0.08)*t)*exp(-t*45)':s=48000:d=0.09",'-ac','1',S+'pop.wav')
run('-f','lavfi','-i','anoisesrc=c=pink:a=0.6:d=0.3:r=48000','-af',"bandpass=f=1800:w=1500,volume='sin(PI*t/0.3)':eval=frame,afade=t=in:d=0.12,afade=t=out:st=0.15:d=0.15",'-ac','1',S+'whoosh.wav')
json.dump({'avant':avant,'apres_resserre':apres_resserre,'duree':duree,'pauses':pauses,'deb':deb,'fin':fin},open(S+'rapport.json','w'))
print(round(avant,2),round(apres_resserre,2),round(duree,2),len(pauses))
