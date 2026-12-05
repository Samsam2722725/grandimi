# V7 : découpage fourni par l'utilisateur (55 s), mots clés orange, pops sur les mots clés, whoosh à chaque changement de séquence
import json, re, subprocess, shutil, numpy as np, soundfile as sf
S='/tmp/claude-0/s/926962757214/scratchpad/'; A=S+'au/'
U='/root/.claude/uploads/11b6c983-5c06-5be4-8fac-2acdbc0a4909/'
D='/home/user/grandimi/video/public/demo3d/'
DUREE=55.0; FPS=30
SEQ=[(0.0,'perso'),(11.1,'tel'),(13.5,'tel'),(20.3,'tel'),(27.4,'tel'),(30.7,'tel'),(34.4,'tel'),(38.1,'tel'),(42.5,'perso'),(46.7,'tel'),(51.7,'perso')]
SRC={11.1:(1,0.0,4.0),13.5:(5,9.0,13.9),20.3:(1,8.0,16.0),27.4:(2,8.5,13.8),30.7:(1,16.5,19.2),34.4:(6,14.0,18.6),38.1:(5,0.0,2.5),46.7:(7,0.0,4.6)}
C={1:'e1d718a9-1CEC6E0D-1D84-4373-B71E-33689F88ED5B.mov',2:'5f452475-136DDD42-37A6-4290-BC41-FA066D8DC200.mov',
   5:'2473559f-165E4F7D-E238-4C58-BA5D-A4B1C697A899.mov',6:'2fa435c7-4A81A94F-535A-4B74-96E0-65BA3061C4CC.mov',7:'acb01a01-210561FF-4876-49A7-990B-F396315DCDB2.mov'}
bornes=[s[0] for s in SEQ]+[DUREE]
# vidéo de l'écran sur toute la durée (noir quand le téléphone est caché)
inp=[];f=[];k=0
for i,(t0,typ) in enumerate(SEQ):
    d=bornes[i+1]-t0
    if typ=='tel':
        c,a,b=SRC[t0];inp+=['-i',U+C[c]]
        f.append(f'[{k}:v]trim=start={a}:end={b},setpts=(PTS-STARTPTS)*{d/(b-a):.4f},scale=720:1280,fps=30,tpad=stop_mode=clone:stop_duration=1,trim=duration={d:.4f},setsar=1[v{k}]')
    else:
        inp+=['-f','lavfi','-i',f'color=black:s=720x1280:r=30:d={d:.4f}'];f.append(f'[{k}:v]setsar=1[v{k}]')
    k+=1
f.append(''.join(f'[v{i}]' for i in range(k))+f'concat=n={k}:v=1:a=0[v]')
subprocess.run(['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f),'-map','[v]','-c:v','libx264','-crf','20','-pix_fmt','yuv420p',D+'ecran_v7.mp4'],check=True)
# mots et mots clés
mots=json.load(open(A+'mots.json'));norm=lambda x:re.sub(r"[^a-zàâçéèêëîïôûùüÿœ'0-9%]","",x.lower())
W=[norm(m['m']) for m in mots]
def cle(i):
    w=W[i];n=len(W)
    if w=='5' and i+1<n and W[i+1]=='cm': return True
    if w=='cm' and i>0 and W[i-1]=='5': return True
    return w in ('grandimi',"d'1m85",'important','80%','routine','grâce')
out=[];bumps=[]
for i,m in enumerate(mots):
    if not W[i]: continue
    o=cle(i); out.append({'t':m['t'],'m':m['m'].strip(),'o':o})
    if o and not (W[i]=='cm'): bumps.append(round(m['t'],3))
# volume pour la bouche
a,sr=sf.read(A+'voix_traitee.wav');n=int(DUREE*FPS);vol=[]
for i in range(n):
    x=a[int(i*sr/FPS):int((i+1)*sr/FPS)];vol.append(float(np.sqrt(np.mean(x**2))) if len(x) else 0)
mx=max(vol);vol=[round(min(1,v/mx*1.4),3) for v in vol]
# mix audio : voix + whoosh aux changements de séquence + pop sur les mots clés
whoosh=[round(t-0.15,3) for t in bornes[1:-1]]
inp=['-i',A+'voix_traitee.wav'];fl=['[0:a]aformat=channel_layouts=stereo,apad=whole_dur=55[v]'];lab=['[v]'];q=1
for t in whoosh:
    inp+=['-i',A+'whoosh.wav'];fl.append(f'[{q}:a]volume=0.12,adelay={int(t*1000)}:all=1,aformat=channel_layouts=stereo[s{q}]');lab.append(f'[s{q}]');q+=1
for t in bumps:
    inp+=['-i',A+'pop.wav'];fl.append(f'[{q}:a]volume=0.18,adelay={int(t*1000)}:all=1,aformat=channel_layouts=stereo[s{q}]');lab.append(f'[s{q}]');q+=1
fl.append(''.join(lab)+f'amix=inputs={q}:normalize=0:duration=first,alimiter=limit=0.89:level=false[a]')
subprocess.run(['ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',';'.join(fl),'-map','[a]','-t','55','-c:a','aac','-b:a','192k','-ar','48000',D+'audio_v7.m4a'],check=True)
json.dump({'frames':n,'vol':vol,'mots':out,'bumps':bumps,'seq':SEQ,'whoosh':whoosh},open(D+'v7.json','w'),ensure_ascii=False)
print('bumps',bumps);print('mots',len(out))
