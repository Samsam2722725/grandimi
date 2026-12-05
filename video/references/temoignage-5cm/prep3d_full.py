import json, subprocess, numpy as np, soundfile as sf, os
S='/tmp/claude-0/s/926962757214/scratchpad/'
U='/root/.claude/uploads/11b6c983-5c06-5be4-8fac-2acdbc0a4909/'
D='/home/user/grandimi/video/public/demo3d/'; os.makedirs(D,exist_ok=True)
a,sr=sf.read(S+'voix_v2.wav'); END=len(a)/sr; sf.write(D+'voix.wav',a,sr)
fps=30; n=int(round(END*fps)); vol=[]
for i in range(n):
    x=a[int(i*sr/fps):int((i+1)*sr/fps)]; vol.append(float(np.sqrt(np.mean(x**2))) if len(x) else 0)
m=max(vol); vol=[round(min(1,v/m*1.4),3) for v in vol]
segs=json.load(open(S+'voix_v2.json')); starts=[s['debut'] for s in segs]
aff=["J'ai pris 5 centimètres en 1 mois et demi, comme je vous l'ai dit dans une précédente vidéo.","Aujourd'hui je vais vous montrer direct comment j'ai fait, avec quel site.","Donc je vous montre ça les gars.","Donc le site c'est Grandimi.","T'arrives au début, t'as un petit questionnaire, que je vais faire plus tard.","Moi je crois que j'avais mis aux alentours d'1m85, donc on va mettre pareil.","Après hop, un petit questionnaire avec quelques informations à rentrer sur vous.","Des informations simples à rentrer, franchement il n'y a rien de compliqué.","La taille des parents, si vous ne connaissez pas, mettez « je ne connais pas ».","Ensuite c'est la posture, c'est hyper important.","Ça va déterminer vos jours de repos et les jours où vous allez faire des étirements.","Et les étirements, mon frère, il n'y a rien de plus important, sérieusement.","Je dirais pas le plus important, mais ça fait 80 % du truc.","Ensuite hop, et là les gars ça vous crée une routine de A à Z, comme moi ça me l'a fait.","Et c'est grâce à ça que j'ai pris 5 centimètres.","Donc voilà."]
mots=[]
for i,(st,t) in enumerate(zip(starts,aff)):
    e=starts[i+1] if i+1<len(starts) else END-0.5
    w=[x for x in t.split() if x not in '«»']; f0,f1=int(st*fps),int((e-0.05)*fps)
    sp=[k for k in range(f0,min(f1,n)) if vol[k]>0.08] or list(range(f0,f1))
    tot=sum(len(x)+1 for x in w); acc=0
    for x in w:
        mots.append({'t':round(sp[min(len(sp)-1,int(acc/tot*len(sp)))]/fps,3),'m':x,'s':i}); acc+=len(x)+1
PHONE_IN=7.6
C={1:'e1d718a9-1CEC6E0D-1D84-4373-B71E-33689F88ED5B.mov',2:'5f452475-136DDD42-37A6-4290-BC41-FA066D8DC200.mov',
   5:'2473559f-165E4F7D-E238-4C58-BA5D-A4B1C697A899.mov',6:'2fa435c7-4A81A94F-535A-4B74-96E0-65BA3061C4CC.mov',7:'acb01a01-210561FF-4876-49A7-990B-F396315DCDB2.mov'}
# écrans de l'original (temps absolus) -> équivalent Grandimi
groupes=[(7.6,[(5,9.0,13.9)]),            # taille visée 150->186->185
 (15.0,[(1,0.0,4.0)]),                     # sexe + âge -> date de naissance
 (17.5,[(1,8.0,16.0)]),                    # taille et poids
 (23.8,[(2,8.5,13.8)]),                    # taille des parents
 (29.3,[(6,19.0,22.3)]),                   # séances par semaine -> jours par semaine
 (33.8,[(2,0.0,3.0)]),                     # posture -> sports (pas d'écran posture)
 (37.8,[(2,3.0,8.5)]),                     # sommeil
 (43.8,[(6,0.0,3.5),(6,14.0,18.6),(7,0.0,4.6)])]  # analyse du potentiel
bounds=[g[0] for g in groupes]+[END]
inp=[];f=[];k=0;coupes=[]
for gi,(_,lst) in enumerate(groupes):
    Dg=bounds[gi+1]-bounds[gi];tot=sum(b-a for _,a,b in lst);t=bounds[gi]
    for c,a0,b0 in lst:
        d=Dg*(b0-a0)/tot; coupes.append(round(t,3)); t+=d
        inp+=['-i',U+C[c]]
        f.append(f'[{k}:v]trim=start={a0}:end={b0},setpts=(PTS-STARTPTS)*{d/(b0-a0):.4f},scale=720:1280,fps=30,tpad=stop_mode=clone:stop_duration=1,trim=duration={d:.4f},setsar=1[v{k}]');k+=1
f.append(''.join(f'[v{i}]' for i in range(k))+f'concat=n={k}:v=1:a=0[v]')
subprocess.run(['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f),'-map','[v]','-c:v','libx264','-crf','20','-pix_fmt','yuv420p',D+'ecran.mp4'],check=True)
json.dump({'vol':vol,'mots':mots,'frames':n,'phoneIn':PHONE_IN,'coupes':coupes[1:],'zooms':[[starts[3],starts[4]],[starts[15],END]]},open(D+'data.json','w'),ensure_ascii=False)
print(n,coupes)
