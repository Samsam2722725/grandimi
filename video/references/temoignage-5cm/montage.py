import subprocess, json
U='/root/.claude/uploads/11b6c983-5c06-5be4-8fac-2acdbc0a4909/'
S='/tmp/claude-0/s/926962757214/scratchpad/'
C={1:'e1d718a9-1CEC6E0D-1D84-4373-B71E-33689F88ED5B.mov',2:'5f452475-136DDD42-37A6-4290-BC41-FA066D8DC200.mov',
   5:'2473559f-165E4F7D-E238-4C58-BA5D-A4B1C697A899.mov',6:'2fa435c7-4A81A94F-535A-4B74-96E0-65BA3061C4CC.mov',7:'acb01a01-210561FF-4876-49A7-990B-F396315DCDB2.mov'}
# (clip, début, fin, durée voulue) — calé sur voix.json
plans=[(1,0,8.0,8.2),(1,8.0,18.0,4.6),(2,10.0,18.0,4.7),(5,10.0,13.9,3.45),(2,0.0,10.0,6.85),(6,12.0,18.6,4.0),(7,0.0,4.6,3.8)]
inp=[];f=[]
for i,(c,a,b,d) in enumerate(plans):
    inp+=['-i',U+C[c]]
    if b-a<0.2:  # image figée
        f.append(f'[{i}:v]trim=start={a-0.05}:duration=0.05,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration={d},trim=duration={d},scale=1080:1920,fps=30,setsar=1[v{i}]')
    else:
        f.append(f'[{i}:v]trim=start={a}:end={b},setpts=(PTS-STARTPTS)*{d/(b-a):.4f},scale=1080:1920,fps=30,trim=duration={d},setsar=1[v{i}]')
f.append(''.join(f'[v{i}]' for i in range(len(plans)))+f'concat=n={len(plans)}:v=1:a=0[cat]')
F='/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'
def dt(txt,y,t0,t1,size=64):
    open(S+f'txt_{y}.txt','w').write(txt)
    return f"drawtext=fontfile={F}:textfile={S}txt_{y}.txt:fontsize={size}:fontcolor=white:borderw=5:bordercolor=black@0.85:box=1:boxcolor=black@0.55:boxborderw=24:line_spacing=12:x=(w-text_w)/2:y={y}:enable='between(t,{t0},{t1})'"
f.append('[cat]'+','.join([dt("Pov : j'ai testé le site qui te crée\nta routine de A à Z",1270,0,8.2),
                         dt('grandimi.com',1430,6.4,8.2,96),dt('grandimi.com',1300,31.8,35.6,110)])+'[v]')
# voix + whooshs discrets aux changements de plan
cuts=[8.2,12.8,17.5,20.95,27.8,31.8]
n=len(plans);inp+=['-i',S+'voix.wav'];
aud=[f'[{n}:a]aresample=48000,apad=whole_dur=35.6[voix]']
for j,t in enumerate(cuts):
    inp+=['-i','/home/user/grandimi/video/public/sfx/whoosh.wav']
    aud.append(f'[{n+1+j}:a]aresample=48000,volume=0.2,adelay={int((t-0.15)*1000)}:all=1[w{j}]')
aud.append('[voix]'+''.join(f'[w{j}]' for j in range(len(cuts)))+f'amix=inputs={len(cuts)+1}:normalize=0:duration=first[a]')
cmd=['ffmpeg','-y','-loglevel','error']+inp+['-filter_complex',';'.join(f+aud),'-map','[v]','-map','[a]','-t','35.6','-c:v','libx264','-crf','18','-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k',S+'grandimi_demo.mp4']
subprocess.run(cmd,check=True);print('ok')
