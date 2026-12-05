# Voix ElevenLabs : segments trouvés dans la transcription, écrans de l'original recalés par interpolation
import json, subprocess, shutil, numpy as np, soundfile as sf, re
S='/tmp/claude-0/s/926962757214/scratchpad/'
U='/root/.claude/uploads/11b6c983-5c06-5be4-8fac-2acdbc0a4909/'
D='/home/user/grandimi/video/public/demo3d/'
shutil.copy(S+'voix_el.wav',D+'voix_el.wav')
a,sr=sf.read(S+'voix_el.wav'); END=len(a)/sr+0.6
mots=json.load(open(S+'mots_el.json'))
norm=lambda x:re.sub(r"[^a-zàâçéèêëîïôûùüÿœ'0-9]","",x.lower())
ancres=[["j'ai"],["aujourd'hui"],["donc","je","vous","montre"],["donc","le","site"],["donc","t'arrives"],["donc","moi"],["après","hop"],["des","simples"],["taille","des","parents"],["hop","ensuite"],["ça","va","déterminer"],["et","les","étirements"],["genre","c'est"],["ensuite","hop"],["et","c'est","grâce"],["donc","voilà"]]
W=[norm(m['m']) for m in mots]; seg=[];k=0
for an in ancres:
    while not all(k+j<len(W) and W[k+j]==an[j] for j in range(len(an))): k+=1
    seg.append(k); k+=1
starts=[mots[i]['t'] for i in seg]
for i,m in enumerate(mots): m['s']=max(j for j,s in enumerate(seg) if s<=i)
for m in mots: m['m']=m['m'].replace('1m85','1m85')
print([round(s,2) for s in starts], round(END,2))
O=[0,4,6,8,9,12,16,21,24,29,31,35,38,43,47,49,50.8]; N=starts+[END-0.4]
warp=lambda t: float(np.interp(t,O,N))
fps=30;n=int(round(END*fps));vol=[]
for i in range(n):
    x=a[int(i*sr/fps):int((i+1)*sr/fps)]; vol.append(float(np.sqrt(np.mean(x**2))) if len(x) else 0)
mx=max(vol);vol=[round(min(1,v/mx*1.4),3) for v in vol]
C={1:'e1d718a9-1CEC6E0D-1D84-4373-B71E-33689F88ED5B.mov',2:'5f452475-136DDD42-37A6-4290-BC41-FA066D8DC200.mov',
   5:'2473559f-165E4F7D-E238-4C58-BA5D-A4B1C697A899.mov',6:'2fa435c7-4A81A94F-535A-4B74-96E0-65BA3061C4CC.mov',7:'acb01a01-210561FF-4876-49A7-990B-F396315DCDB2.mov'}
groupes=[(7.6,[(5,9.0,13.9)]),(15.0,[(1,0.0,4.0)]),(17.5,[(1,8.0,16.0)]),(23.8,[(2,8.5,13.8)]),(29.3,[(6,19.0,22.3)]),(33.8,[(2,0.0,3.0)]),(37.8,[(2,3.0,8.5)]),(43.8,[(6,0.0,3.5),(6,14.0,18.6),(7,0.0,4.6)])]
bounds=[warp(g[0]) for g in groupes]+[END]
inp=[];f=[];k=0;coupes=[]
for gi,(_,lst) in enumerate(groupes):
    Dg=bounds[gi+1]-bounds[gi];tot=sum(b-a0 for _,a0,b in lst);t=bounds[gi]
    for c,a0,b0 in lst:
        d=Dg*(b0-a0)/tot;coupes.append(round(t,3));t+=d;inp+=['-i',U+C[c]]
        f.append(f'[{k}:v]trim=start={a0}:end={b0},setpts=(PTS-STARTPTS)*{d/(b0-a0):.4f},scale=720:1280,fps=30,tpad=stop_mode=clone:stop_duration=1,trim=duration={d:.4f},setsar=1[v{k}]');k+=1
f.append(''.join(f'[v{i}]' for i in range(k))+f'concat=n={k}:v=1:a=0[v]')
subprocess.run(['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f),'-map','[v]','-c:v','libx264','-crf','20','-pix_fmt','yuv420p',D+'ecran_el.mp4'],check=True)
fin_analyse=bounds[-1]-0.5
json.dump({'vol':vol,'mots':mots,'frames':n,'phoneIn':bounds[0],'coupes':coupes[1:],'zooms':[[starts[3],starts[4]],[starts[15],END]],
  'voix':'demo3d/voix_el.wav','ecran':'demo3d/ecran_el.mp4','sons':{'pop':[bounds[0]],'tick':[starts[3]+0.25],'sparkle':[starts[14]]},'musique':0.06},
  open(D+'data.json','w'),ensure_ascii=False)
print([round(b,2) for b in bounds])
