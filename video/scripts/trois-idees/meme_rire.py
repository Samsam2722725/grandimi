# Meme « je me moque de mon pote » : passage 44,27 à 48,97 s de la source, cadre 1080x1200, textes de texte.html
import subprocess
A,B=44.27,48.97;D=B-A
subprocess.run(['node','-e',"const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+process.cwd()+'/texte.html');await p.evaluate(()=>document.fonts.ready);console.log(await p.evaluate(()=>[...document.fonts].map(f=>f.status)+' '+[...document.querySelectorAll('.t')].map(e=>{const r=document.createRange();r.selectNodeContents(e);const c=r.getBoundingClientRect();return [c.left|0,c.right|0,c.top|0,c.bottom|0]}).join(' | ')));await p.screenshot({path:'texte.png',omitBackground:true});await b.close()})()"],check=True)
y=f"150+330*(t/{D})*(t/{D})*(3-2*t/{D})"
fc=f"[0:v]setpts=PTS-STARTPTS,fps=30,crop=1080:1200:0:'{y}',pad=1080:1920:0:330:black[v];[v][1:v]overlay=0:0,format=yuv420p[o];[0:a]aresample=48000,afade=t=in:d=0.03,afade=t=out:st={D-.08:.2f}:d=0.08[a]"
subprocess.run(['ffmpeg','-v','error','-y','-ss',str(A),'-t',str(D),'-i','hd.mp4','-i','texte.png','-filter_complex',fc,'-map','[o]','-map','[a]','-c:v','libx264','-crf','15','-preset','medium','-c:a','aac','-b:a','192k','-movflags','+faststart','../V33-pote.mp4'],check=True)
