# Version 30 s : phrases de l'original conservées 0,1,2,3,5,8,9,10,13,14,15 ; écrans dans le même ordre
import json, subprocess, numpy as np, soundfile as sf
S='/tmp/claude-0/s/926962757214/scratchpad/'
U='/root/.claude/uploads/11b6c983-5c06-5be4-8fac-2acdbc0a4909/'
D='/home/user/grandimi/video/public/demo3d/'
a,sr=sf.read(S+'voix_v2.wav'); segs=json.load(open(S+'voix_v2.json')); st=[s['debut'] for s in segs]+[len(a)/sr]
aff=["J'ai pris 5 centimètres en 1 mois et demi, comme je vous l'ai dit dans une précédente vidéo.","Aujourd'hui je vais vous montrer direct comment j'ai fait, avec quel site.","Donc je vous montre ça les gars.","Donc le site c'est Grandimi.","T'arrives au début, t'as un petit questionnaire, que je vais faire plus tard.","Moi je crois que j'avais mis aux alentours d'1m85, donc on va mettre pareil.","Après hop, un petit questionnaire avec quelques informations à rentrer sur vous.","Des informations simples à rentrer, franchement il n'y a rien de compliqué.","La taille des parents, si vous ne connaissez pas, mettez « je ne connais pas ».","Ensuite c'est la posture, c'est hyper important.","Ça va déterminer vos jours de repos et les jours où vous allez faire des étirements.","Et les étirements, mon frère, il n'y a rien de plus important, sérieusement.","Je dirais pas le plus important, mais ça fait 80 % du truc.","Ensuite hop, et là les gars ça vous crée une routine de A à Z, comme moi ça me l'a fait.","Et c'est grâce à ça que j'ai pris 5 centimètres.","Donc voilà."]
garde=[0,1,2,3,5,8,9,10,13,14,15]
out=[np.zeros(int(0.1*sr))];t=0.1;ns={}
for i in garde:
    x=a[int(st[i]*sr):int(st[i+1]*sr)]; idx=np.where(np.abs(x)>0.01)[0]; x=x[max(0,idx[0]-300):idx[-1]+600]
    ns[i]=t; out+=[x,np.zeros(int(0.1*sr))]; t+=len(x)/sr+0.1
END=t+0.8; out.append(np.zeros(int(0.8*sr))); v=np.concatenate(out); sf.write(D+'voix30.wav',v,sr)
fps=30;n=int(round(END*fps));vol=[]
for k in range(n):
    x=v[int(k*sr/fps):int((k+1)*sr/fps)]; vol.append(float(np.sqrt(np.mean(x**2))) if len(x) else 0)
m=max(vol);vol=[round(min(1,q/m*1.4),3) for q in vol]
mots=[]
for j,i in enumerate(garde):
    e=ns[garde[j+1]] if j+1<len(garde) else END-0.5
    w=[x for x in aff[i].split() if x not in '«»'];f0,f1=int(ns[i]*fps),int((e-0.05)*fps)
    sp=[k for k in range(f0,min(f1,n)) if vol[k]>0.08] or list(range(f0,f1));tot=sum(len(x)+1 for x in w);acc=0
    for x in w: mots.append({'t':round(sp[min(len(sp)-1,int(acc/tot*len(sp)))]/fps,3),'m':x});acc+=len(x)+1
C={1:'e1d718a9-1CEC6E0D-1D84-4373-B71E-33689F88ED5B.mov',2:'5f452475-136DDD42-37A6-4290-BC41-FA066D8DC200.mov',
   5:'2473559f-165E4F7D-E238-4C58-BA5D-A4B1C697A899.mov',6:'2fa435c7-4A81A94F-535A-4B74-96E0-65BA3061C4CC.mov',7:'acb01a01-210561FF-4876-49A7-990B-F396315DCDB2.mov'}
PH=ns[2]+0.8
groupes=[(PH,[(5,9.0,13.9)]),(ns[8],[(2,8.5,13.8)]),(ns[9],[(6,19.0,22.3),(2,3.0,8.5)]),(ns[13],[(6,0.0,3.5),(6,14.0,18.6),(7,0.0,4.6)])]
bounds=[g[0] for g in groupes]+[END]
inp=[];f=[];k=0;coupes=[]
for gi,(_,lst) in enumerate(groupes):
    Dg=bounds[gi+1]-bounds[gi];tot=sum(b-a0 for _,a0,b in lst);tt=bounds[gi]
    for c,a0,b0 in lst:
        d=Dg*(b0-a0)/tot;coupes.append(round(tt,3));tt+=d;inp+=['-i',U+C[c]]
        f.append(f'[{k}:v]trim=start={a0}:end={b0},setpts=(PTS-STARTPTS)*{d/(b0-a0):.4f},scale=720:1280,fps=30,tpad=stop_mode=clone:stop_duration=1,trim=duration={d:.4f},setsar=1[v{k}]');k+=1
f.append(''.join(f'[v{q}]' for q in range(k))+f'concat=n={k}:v=1:a=0[v]')
subprocess.run(['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f),'-map','[v]','-c:v','libx264','-crf','20','-pix_fmt','yuv420p',D+'ecran30.mp4'],check=True)
json.dump({'vol':vol,'mots':mots,'frames':n,'phoneIn':PH,'coupes':coupes[1:],'zooms':[[ns[3],ns[5]],[ns[15],END]],'voix':'demo3d/voix30.wav','ecran':'demo3d/ecran30.mp4'},open(D+'data30.json','w'),ensure_ascii=False)
print(round(END,2),coupes)
