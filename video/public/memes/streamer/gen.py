B=open('barre.txt').read()
ST='''<!doctype html><meta charset=utf8><link rel=stylesheet href=commun.css>
<style>.ch{border-radius:26px;padding:18px 26px;background:linear-gradient(155deg,#202024ea,#101012f0);border:1.5px solid #ffffff22;box-shadow:0 18px 50px #000a,inset 0 1px 0 #ffffff1f}.ch .l{font-size:25px}.ch b{display:block;font-weight:800;letter-spacing:-.035em;font-variant-numeric:tabular-nums;line-height:1.12;white-space:nowrap}.ch b i{font-style:normal;font-size:.5em;letter-spacing:0;margin-left:.15em}</style>'''
FN='''const $=i=>document.getElementById(i),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),p=(t,a,d)=>cl((t-a)/d),out=x=>1-(1-x)**4,io=x=>x<.5?4*x**3:1-(-2*x+2)**3/2,res=x=>x<=0?0:x>=1?1:1-Math.exp(-6.5*x)*Math.cos(11*x),fr=(v,d=1)=>v.toFixed(d).replace('.',',');
const F=2.8,AV=4.7,FIN=9.46;const cx=$('pt').getContext('2d'),R=[...Array(60)].map((_,i)=>[(i*379)%1080,(i*617)%1215,1+(i*7%5)/2,.4+(i*13%10)/14]);
const poussiere=(t,c)=>{cx.clearRect(0,0,1080,1215);for(const[a,b,r,v]of R){cx.fillStyle=`rgba(${c},${.12+.35*v})`;cx.beginPath();cx.arc(a+14*Math.sin(t+a),(b-t*46*v+3000)%1215,r*1.5,0,7);cx.fill()}};
const barre=t=>{$('ch').style.width=96*io(p(t,0,F-.05))+4+'%';$('ch').style.opacity=1-p(t,F,.25)};
'''
FOND='<div class="a sc" id=sc style="top:%dpx;height:%dpx"><div class=a id=lu style="inset:0"></div><div class="a gr"></div><canvas class=a id=pt width=1080 height=1215></canvas>'
open('e.html','w').write(ST+FOND%(385,1215)+'''
<canvas class=a id=os2 width=700 height=1090 style="left:390px;top:118px;-webkit-mask-image:linear-gradient(#000 82%,transparent)"></canvas>
<div class="a ch" id=k0 style="left:44px;top:140px;width:372px;height:162px"><div class=l>Âge</div><b id=v0 style="font-size:92px"></b></div>
<div class="a ch" id=k1 style="left:44px;top:322px;width:372px;height:138px"><div class=l>Cartilage de croissance</div><b id=v1 style="font-size:58px"></b></div>
<div class="a ch" id=k2 style="left:44px;top:480px;width:372px;height:162px"><div class=l>Croissance restante</div><b id=v2 style="font-size:88px"></b></div>
<div class=a id=pr style="left:640px;top:1010px;width:396px;text-align:right"><div class=n id=pc style="font-size:112px;line-height:1"></div><div id=et style="font-size:27px;font-weight:600;color:#ffb388"></div></div>
'''+B+'</div><script src=os2.b.js></script><script>'+FN+'''
window.seek=t=>{barre(t);
 // 0-2,8 analyse ; « Fallait » : soudé ; « c'est avant » : 14 ans ; « la 75e » : 21 ans
 const s=io(p(t,.15,2.25)),sy=1.75-7*s,st=t>=F?1:0,r=io(p(t,AV,.8)),g=p(t,AV+.8,3.6),f=io(p(t,FIN,.8));
 let a=21-7*r+1.2*g;a+=(21-a)*f;const ou=cl(1-(a-15.4)/4.4),cr=cl((a-14)/5),fe=a>19.7,c2=t>FIN+.55?p(t,FIN+.55,.7):t>AV+.6?p(t,AV+.6,.7):p(t,F,.7);
 os2(t,t<F?0:ou,t<F?1:cr,s>=1?-9:sy,st,t<F?0:c2);
 const co=t<F?'255,170,110':fe?'255,90,70':'90,190,255';poussiere(t,co);
 const h=t<F?'90,38,14':fe?'120,14,8':'10,62,105';$('lu').style.background=`radial-gradient(760px 700px at 70% 40%,rgba(${h},${t<F?.7:.75+.12*Math.sin(t*6)}),transparent)`;
 const V=(i,h,c,d)=>{$('v'+i).innerHTML=h;$('v'+i).style.color=c;$('k'+i).style.borderColor=d};const cc=fe?'#ff4a3e':'#4cc9f5';
 V(0,`${Math.floor(a+.02)}<i>ans</i>`,t<F?'#fff':cc,t<F?'#ffffff22':cc);
 V(1,t<F?'analyse'+'.'.repeat(1+Math.floor(t*5)%3):fe?'soudé':'ouvert',t<F?'#8f8f96':cc,t<F?'#ffffff22':cc);
 // 14 ans : 165 cm aujourd'hui, 180,1 cm estimés par le moteur
 const re=fe?0:15*cl((17.5-a)/3.45);V(2,t<F?'?':(fe?'0':'≈ '+Math.round(re))+'<i>cm</i>',t<F?'#8f8f96':cc,t<F?'#ffffff22':cc);
 for(const i of[0,1,2]){const ch=t>=FIN+.55?p(t,FIN+.55+i*.05,.5):t>=AV+.6?p(t,AV+.6+i*.05,.5):t>=F?p(t,F+i*.05,.5):1,e=p(t,.05+i*.12,.4);$('k'+i).style.transform=`translateX(${-60*(1-out(e))}px) scale(${1+.12*(1-res(ch))})`;$('k'+i).style.opacity=e;$('k'+i).style.filter=ch<1?`brightness(${1+.9*(1-out(ch))})`:''}
 const v=Math.round(100*io(p(t,.1,2.55)));$('pc').innerHTML=v+'<em>%</em>';$('et').textContent=v<40?'Scan de l’os':v<85?'Lecture du cartilage':'Calcul de ce qu’il reste';$('pr').style.opacity=1-p(t,F-.05,.1);
 const k=t>=F&&t<F+.5?10*Math.exp(-(t-F)*9):t>=FIN+.55?8*Math.exp(-(t-FIN-.55)*9):0;$('os2').style.transform=`translate(${k*Math.sin(t*95)}px,${k*Math.cos(t*80)}px)`}
</script>''')
open('f.html','w').write(ST+'''<div class=a id=com style="left:56px;top:138px;width:850px;background:#fff;color:#161823;border-radius:28px;padding:22px 30px 26px;transform-origin:15% 100%"><div style="display:flex;gap:18px;align-items:center"><div style="width:58px;height:58px;border-radius:50%;background:linear-gradient(140deg,#8ec5ff,#4b6bff);display:grid;place-items:center;font-weight:800;font-size:29px;color:#fff">A</div><div style="font-size:27px;color:#77787f;font-weight:600">Réponse au commentaire de un_abonne</div></div><div style="font-size:46px;line-height:1.18;font-weight:750;margin-top:12px;letter-spacing:-.015em">J’ai 22 ans, c’est trop tard pour grandir ?</div><div class=a style="left:60px;bottom:-20px;border:20px solid transparent;border-top-color:#fff;border-bottom:0;border-right-width:12px"></div></div>
'''+FOND%(420,1180)+'''
<canvas class=a id=ja width=1080 height=1180></canvas>
<div class=a id=ce style="left:290px;top:268px;width:500px;text-align:center"><div id=ti style="font-size:29px;font-weight:650;color:#c4c4c9"></div><div class=n id=nb style="font-size:150px;line-height:1.02;white-space:nowrap"></div><div id=so style="font-size:28px;font-weight:700"></div></div>
<div class="a ch" id=k0 style="left:36px;top:150px;width:216px;height:142px"><div class=l>Âge</div><b id=v0 style="font-size:66px"></b></div>
<div class="a ch" id=k1 style="left:36px;top:428px;width:216px;height:142px"><div class=l>Taille</div><b id=v1 style="font-size:66px"></b></div>
<div class="a ch" id=k2 style="left:828px;top:150px;width:216px;height:142px"><div class=l>Père</div><b id=v2 style="font-size:66px"></b></div>
<div class="a ch" id=k3 style="left:828px;top:428px;width:216px;height:142px"><div class=l>Mère</div><b id=v3 style="font-size:66px"></b></div>
<div class="a ch" id=k4 style="left:656px;top:690px;width:388px;height:176px;padding:24px 30px"><div class=l id=l4>Taille adulte estimée</div><b id=v4 style="font-size:88px"></b></div>
<div class="a ch" id=k5 style="left:656px;top:884px;width:388px;height:176px;padding:24px 30px;border-color:#ff7a3a"><div style="font-weight:800;font-size:33px;letter-spacing:-.02em">Optimise ta taille</div><b id=v5 style="font-size:82px;color:#ff7a35"></b></div>
'''+B+'</div><script>'+FN+'''
const g=$('ja').getContext('2d'),X=540,Y=378;
function jauge(t,v,c,calc){g.clearRect(0,0,1080,1180);const T0=Math.PI*.78,T1=Math.PI*2.22,arc=(r,a,b,w,s,bl=0)=>{g.beginPath();g.arc(X,Y,r,a,b);g.lineWidth=w;g.strokeStyle=s;g.shadowBlur=bl;g.shadowColor=s;g.lineCap='round';g.stroke();g.shadowBlur=0};
 const d=g.createRadialGradient(X,Y,20,X,Y,250);d.addColorStop(0,`rgba(${c},.20)`);d.addColorStop(1,`rgba(${c},0)`);g.fillStyle=d;g.fillRect(260,90,560,570);
 arc(218,T0,T1,30,'rgba(255,255,255,.07)');for(let i=0;i<=60;i++){const a=T0+(T1-T0)*i/60,on=i/60<=v,G=i%10==0;g.strokeStyle=on?`rgb(${c})`:'rgba(255,255,255,.22)';g.lineWidth=G?5:2.5;g.beginPath();g.moveTo(X+Math.cos(a)*(G?176:184),Y+Math.sin(a)*(G?176:184));g.lineTo(X+Math.cos(a)*193,Y+Math.sin(a)*193);g.stroke()}
 if(calc>0){for(let i=0;i<3;i++){const a=t*(3.2+i*1.1)*(i%2?-1:1)+i*2;arc(218+(i-1)*24,a,a+1.1+.5*Math.sin(t*3+i),[9,16,5][i],`rgba(255,${130+i*35},${70+i*30},${calc*[.7,1,.6][i]})`,26)}for(let i=0;i<70;i++){const q=(t*.8+i*.137)%1,a=i*2.4+q*2.2,r=250-150*q;g.fillStyle=`rgba(255,170,110,${calc*Math.sin(q*Math.PI)*.8})`;g.beginPath();g.arc(X+Math.cos(a)*r,Y+Math.sin(a)*r,2.6,0,7);g.fill()}}
 else if(v>.005){const e=T0+(T1-T0)*v;arc(218,T0,e,30,`rgb(${c})`,36);arc(218,T0,e,8,'rgba(255,255,255,.45)');g.fillStyle='#fff';g.shadowBlur=30;g.shadowColor='#fff';g.beginPath();g.arc(X+Math.cos(e)*218,Y+Math.sin(e)*218,12,0,7);g.fill();g.shadowBlur=0}else arc(218,T0,T1,30,`rgba(${c},.55)`,30)}
const onde=(q,c)=>{if(q<=0||q>=1)return;g.strokeStyle=`rgba(${c},${1-q})`;g.lineWidth=14*(1-q);g.beginPath();g.arc(X,Y,235+300*out(q),0,7);g.stroke()};
window.seek=t=>{barre(t);const c0=p(t+.2,0,.5);$('com').style.transform=`scale(${.6+.4*res(c0)})`;
 const OP=7.8,re=io(p(t,AV,.7)),fi=io(p(t,FIN,.7)),jeune=t>AV+.35&&t<FIN+.35,o=io(p(t,OP,1)),age=22-7*re+7*fi;
 // 15 ans, 168 cm, mauvaises habitudes : 173,2 puis 178,5 optimisé (moteur)
 const cmv=(5.2*io(p(t,AV+.5,.9))+5.3*o)*(1-fi),v=cmv/12,rouge='255,58,46',or='255,122,53',c=t<F?or:jeune?or:rouge;poussiere(t,t<F||jeune?'255,150,90':'255,80,60');
 jauge(t,v,c,t<F?1:0);for(const x of[F,AV+.5,OP,FIN+.5])onde(p(t,x,.6),x==F||x>9?rouge:or);
 $('lu').style.background=`radial-gradient(720px 620px at 50% 32%,rgba(${t<F||jeune?'110,42,12':'125,12,8'},.75),transparent)`;
 const pc=Math.round(100*io(p(t,.1,2.6)));$('ti').textContent=t<F?'Analyse':'Croissance restante';$('nb').innerHTML=t<F?pc+'<em>%</em>':jeune?'+'+fr(cmv)+'<em>cm</em>':'0<em>cm</em>';$('nb').style.color=t<F?'#fff':`rgb(${c})`;$('nb').style.fontSize=t<F?'150px':jeune?(cmv>=9.95?'92px':'112px'):'190px';
 $('so').textContent=t<F?(pc<45?'Lecture du profil':'Calcul de la croissance'):jeune?'à 15 ans':'à 22 ans, c’est fini';$('so').style.color=t<F?'#ffb388':`rgb(${c})`;
 const e=t>=FIN+.35?p(t,FIN+.35,.5):t>=OP?1:t>=AV+.35?p(t,AV+.35,.5):t>=F?p(t,F,.55):1;$('ce').style.transform=`translateY(${t<F?0:-6}px) scale(${1+.3*(1-res(e))})`;$('ce').style.filter=e<1?`brightness(${1+1.2*(1-out(e))})`:'';
 const D=[[.2,10,age,'ans'],[.65,120,172-4*re+4*fi,'cm'],[1.1,150,180,'cm'],[1.55,140,167,'cm']];D.forEach((d,i)=>{const q=p(t,d[0],.5),z=p(t,d[0]-.15,.35);$('v'+i).innerHTML=q?Math.round(d[1]+(d[2]-d[1])*out(q))+`<i>${d[3]}</i>`:'–';$('k'+i).style.opacity=.3+.7*z;$('k'+i).style.transform=`scale(${.92+.08*res(z)})`;$('k'+i).style.borderColor=(q>0&&t<d[0]+.45)?'#ff7a3a':i==0&&t>=F?`rgb(${c})`:'#ffffff22'});$('v0').style.color=t<F?'#fff':`rgb(${c})`;
 const k=(id,a)=>{const q=p(t,a,.55)*(1-p(t,FIN,.25));$(id).style.opacity=cl(q*4);$(id).style.transform=`translateY(${(1-res(p(t,a,.55)))*90}px)`};k('k4',AV+.6);k('k5',OP-.1);
 $('v4').innerHTML=fr(168+cmv+0)+'<i>cm</i>';$('v5').innerHTML='+'+fr(5.3*o)+'<i>cm</i>'}
</script>''')
