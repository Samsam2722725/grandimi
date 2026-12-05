# V2 : script exact de l'original (site = Grandimi), phrases calées sur leurs temps d'origine
import json, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
S='/tmp/claude-0/s/926962757214/scratchpad/'
U='/root/.claude/uploads/11b6c983-5c06-5be4-8fac-2acdbc0a4909/'
k=Kokoro(S+'kokoro/kokoro.onnx',S+'kokoro/voices-v1.0.bin')
seg=[(0,"J'ai pris cinq centimètres en un mois et demi, comme je vous l'ai dit dans une précédente vidéo."),
(4,"Aujourd'hui, je vais vous montrer direct comment j'ai fait, avec quel site."),
(6,"Donc je vous montre ça, les gars."),
(8,"Donc le site, c'est Grandimi."),
(9,"T'arrives au début, t'as un petit questionnaire, que je vais faire plus tard."),
(12,"Moi, je crois que j'avais mis aux alentours d'un mètre quatre-vingt-cinq, donc on va mettre pareil."),
(16,"Après, hop, un petit questionnaire avec quelques informations à rentrer sur vous."),
(21,"Des informations simples à rentrer, franchement, il n'y a rien de compliqué."),
(24,"La taille des parents : si vous ne connaissez pas, mettez « je ne connais pas »."),
(29,"Ensuite, c'est la posture, c'est hyper important."),
(31,"Ça va déterminer vos jours de repos et les jours où vous allez faire des étirements."),
(35,"Et les étirements, mon frère, il n'y a rien de plus important, sérieusement."),
(38,"Je dirais pas le plus important, mais ça fait quatre-vingts pour cent du truc."),
(43,"Ensuite, hop, et là, les gars, ça vous crée une routine de A à Z, comme moi ça me l'a fait."),
(47,"Et c'est grâce à ça que j'ai pris cinq centimètres."),
(49,"Donc voilà.")]
SR=24000;clips=[];starts=[];t=0.15
for i,(o,txt) in enumerate(seg):
    nxt=seg[i+1][0] if i+1<len(seg) else 51
    a,_=k.create(txt,voice='ff_siwis',speed=1.0,lang='fr-fr');idx=np.where(np.abs(a)>0.01)[0];a=a[max(0,idx[0]-500):idx[-1]+1000]
    st=max(o+0.15,t);win=nxt+0.15-st-0.08
    if len(a)/SR>win:  # trop long : on accélère (borné à 1.35)
        sp=min(1.35,len(a)/SR/win);a,_=k.create(txt,voice='ff_siwis',speed=sp,lang='fr-fr');idx=np.where(np.abs(a)>0.01)[0];a=a[max(0,idx[0]-500):idx[-1]+1000]
    starts.append(st);clips.append(a);t=st+len(a)/SR+0.08
END=t+0.9
buf=np.zeros(int(END*SR),dtype=np.float32)
for st,a in zip(starts,clips):buf[int(st*SR):int(st*SR)+len(a)]+=a
sf.write(S+'voix_v2.wav',buf,SR)
json.dump([{'debut':round(s,2),'texte':x[1]} for s,x in zip(starts,seg)],open(S+'voix_v2.json','w'),ensure_ascii=False,indent=1)
print('fin',round(END,2),[round(s,1) for s in starts])
# plans : (segment de début, liste de (clip, a, b)) ; chaque groupe dure jusqu'au segment suivant
C={1:'e1d718a9-1CEC6E0D-1D84-4373-B71E-33689F88ED5B.mov',2:'5f452475-136DDD42-37A6-4290-BC41-FA066D8DC200.mov',3:'d5a5f7ab-F7991AFA-4A9D-4CDB-86CA-241358645943.mov',
   5:'2473559f-165E4F7D-E238-4C58-BA5D-A4B1C697A899.mov',6:'2fa435c7-4A81A94F-535A-4B74-96E0-65BA3061C4CC.mov',7:'acb01a01-210561FF-4876-49A7-990B-F396315DCDB2.mov'}
groupes=[(0,[(1,0,5.5)]),(3,[(1,5.5,8.0)]),(5,[(5,10.0,13.9)]),(6,[(1,8.0,20.0)]),(8,[(2,10.0,18.0)]),
 (9,[(2,0.0,8.0),(6,19.0,22.3)]),(11,[(2,8.0,10.5),(3,0.0,8.0),(5,0.0,6.0)]),(13,[(6,0.0,18.6)]),(14,[(7,0.0,4.6)])]
bounds=[0]+[starts[g[0]] for g in groupes[1:]]+[END]
plans=[]
for gi,(s0,lst) in enumerate(groupes):
    D=bounds[gi+1]-bounds[gi];tot=sum(b-a for _,a,b in lst)
    for c,a,b in lst: plans.append((c,a,b,D*(b-a)/tot))
inp=[];f=[]
for i,(c,a,b,d) in enumerate(plans):
    inp+=['-i',U+C[c]]
    f.append(f'[{i}:v]trim=start={a}:end={b},setpts=(PTS-STARTPTS)*{d/(b-a):.4f},scale=1080:1920,fps=30,tpad=stop_mode=clone:stop_duration=1,trim=duration={d:.4f},setsar=1[v{i}]')
f.append(''.join(f'[v{i}]' for i in range(len(plans)))+f'concat=n={len(plans)}:v=1:a=0[cat]')
F='/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf';E='/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
open(S+'h1.txt','w').write("Pov : j'ai pris +5CM en\n1MOIS et DEMI")
open(S+'h2.txt','w').write('grandimi.com')
txt=lambda fi,y,t0,t1,sz,col='white':f"drawtext=fontfile={F}:textfile={S}{fi}:fontsize={sz}:fontcolor={col}:borderw=5:bordercolor=black@0.9:line_spacing=10:x=(w-text_w)/2:y={y}:enable='between(t,{t0},{t1})'"
open(S+'h3.txt','w').write('!!!!');
aff=["J'ai pris 5 centimètres en 1 mois et demi, comme je vous l'ai dit dans une précédente vidéo.","Aujourd'hui je vais vous montrer direct comment j'ai fait, avec quel site.","Donc je vous montre ça les gars.","Donc le site c'est Grandimi.","T'arrives au début, t'as un petit questionnaire, que je vais faire plus tard.","Moi je crois que j'avais mis aux alentours d'1m85, donc on va mettre pareil.","Après hop, un petit questionnaire avec quelques informations à rentrer sur vous.","Des informations simples à rentrer, franchement il n'y a rien de compliqué.","La taille des parents, si vous ne connaissez pas, mettez « je ne connais pas ».","Ensuite c'est la posture, c'est hyper important.","Ça va déterminer vos jours de repos et les jours où vous allez faire des étirements.","Et les étirements, mon frère, il n'y a rien de plus important, sérieusement.","Je dirais pas le plus important, mais ça fait 80 % du truc.","Ensuite hop, et là les gars ça vous crée une routine de A à Z, comme moi ça me l'a fait.","Et c'est grâce à ça que j'ai pris 5 centimètres.","Donc voilà."]
ts=lambda x:f"{int(x//3600)}:{int(x%3600//60):02d}:{x%60:05.2f}"
L=["[Script Info]","PlayResX: 1080","PlayResY: 1920","[V4+ Styles]","Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV",
"Style: S,Inter Display,62,&H00FFFFFF,&H00000000,&H00000000,1,1,6,0,2,60,60,70","[Events]","Format: Layer, Start, End, Style, Text"]
for i,(st,tx) in enumerate(zip(starts,aff)):
    fin=(starts[i+1]-0.05) if i+1<len(starts) else END-0.3
    dur_parole=len(clips[i])/SR; w=tx.split(); g=[' '.join(w[j:j+4]) for j in range(0,len(w),4)]
    tot=sum(len(x) for x in g); t0=st
    for j,x in enumerate(g):
        t1=fin if j==len(g)-1 else t0+dur_parole*len(x)/tot
        L.append(f"Dialogue: 0,{ts(t0)},{ts(t1)},S,{x}"); t0=t1
open(S+'sous_titres.ass','w').write('\n'.join(L))
open(S+'h1.txt','w').write("Pov : j'ai pris +5CM en\n1MOIS et DEMI")
f.append(f"movie={S}masque.png,format=gray[m];[cat]scale=760:1351,format=rgba[sc];[sc][m]alphamerge[ph];movie={S}fond.png,loop=-1:1,fps=30,trim=duration={END:.2f},setpts=PTS-STARTPTS[bg];[bg][ph]overlay=160:395:shortest=1[comp]")
f.append('[comp]'+','.join([txt('h1.txt',150,0,END,68),
  f"drawtext=fontfile={F}:textfile={S}h3.txt:fontsize=62:fontcolor=red:borderw=5:bordercolor=black@0.9:x=775:y=236:enable='between(t,0,{END})'",
  txt('h2.txt',318,starts[3],END,52,'0xFF7A2E'),
  f"subtitles={S}sous_titres.ass:fontsdir=/usr/share/fonts/opentype/inter"])+'[v]')
n=len(plans);inp+=['-i',S+'voix_v2.wav'];aud=[f'[{n}:a]aresample=48000,apad=whole_dur={END}[voix]']
cuts=bounds[1:-1]
for j,tc in enumerate(cuts):
    inp+=['-i','/home/user/grandimi/video/public/sfx/whoosh.wav'];aud.append(f'[{n+1+j}:a]aresample=48000,volume=0.2,adelay={int(max(0,tc-0.15)*1000)}:all=1[w{j}]')
aud.append('[voix]'+''.join(f'[w{j}]' for j in range(len(cuts)))+f'amix=inputs={len(cuts)+1}:normalize=0:duration=first[a]')
subprocess.run(['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f+aud),'-map','[v]','-map','[a]','-t',f'{END:.2f}','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k',S+'grandimi_demo_v2.mp4'],check=True)
print('ok')
