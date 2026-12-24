// Fin « zoom sur le nom du site » : la caméra plonge sur le grandimi.com déjà présent à l'image (élément #site), puis un trait l'entoure.
// Réglages par page : window.CTA={t0,decal,y,larg,clair,estompe}. t0 et les repères sont en secondes de la vidéo finale (decal = retard de la page).
(()=>{const o=Object.assign({t0:7.03,t2:9.12,t3:10.42,decal:0,y:730,larg:880,ya:545,yb:925,l1:'T’as moins de 21 ans ?',l2:'Vérifie si c’est mort',estompe:'.est'},window.CTA||{});
const cam=document.createElement('div');cam.id='cam';cam.style.cssText='position:absolute;inset:0;transform-origin:0 0';
const boite=document.getElementById('bande')||document.body;[...boite.childNodes].filter(n=>!/^(SCRIPT|STYLE|LINK|META)$/.test(n.nodeName)).forEach(n=>cam.appendChild(n));boite.prepend(cam);
const dy0=boite===document.body?0:boite.offsetTop;
const s=document.createElement('style');s.textContent=`@font-face{font-family:TT;src:url(/tts2.ttf)}.ctx{position:absolute;left:0;width:1080px;text-align:center;font:74px/1 TT;color:#fff;-webkit-text-stroke:15px #000;paint-order:stroke fill;white-space:nowrap}`;document.head.appendChild(s);
const L=(t,y)=>{const e=document.createElement('div');e.className='ctx';e.textContent=t;e.style.top=y-37+'px';e.style.opacity=0;document.body.appendChild(e);return e};const A=L(o.l1,o.ya),B=L(o.l2,o.yb);
const sv=document.createElement('div');sv.style.cssText='position:absolute;inset:0';
sv.innerHTML=`<svg width=1080 height=1920><path id=rond pathLength=1 fill=none stroke=#ff4a1c stroke-width=13 stroke-linecap=round stroke-dasharray="1 1" d="M ${540+300} ${o.y-104} C ${540+90} ${o.y-150}, ${540-470} ${o.y-128}, ${540-494} ${o.y-4} C ${540-505} ${o.y+122}, ${540-120} ${o.y+128}, ${540+130} ${o.y+116} C ${540+400} ${o.y+104}, ${540+506} ${o.y+58}, ${540+494} ${o.y-22} C ${540+478} ${o.y-112}, ${540+120} ${o.y-140}, ${540-140} ${o.y-122}"/></svg>`;document.body.appendChild(sv);const rond=sv.querySelector('path');
const cl=x=>Math.min(1,Math.max(0,x)),res=x=>x<=0?0:x>=1?1:1-Math.exp(-6.5*x)*Math.cos(11*x);let F=null;
const mesure=()=>{cam.style.transform='';const r=document.getElementById('site').getBoundingClientRect();F={x:r.left+r.width/2,y:r.top+r.height/2-dy0,w:r.width}};
const page=window.seek;window.seek=tp=>{page(tp);const t=tp-o.decal;if(!F)mesure();
 const u=cl((t-o.t0)/.62),e=u<.5?8*u**4:1-(-2*u+2)**4/2;                       // plongée
 const zm=o.larg/F.w,pouls=a=>.055*Math.exp(-7*Math.max(0,t-a))*(t>=a?1:0);
 let z=Math.exp(Math.log(zm)*e)*(1+.03*cl((t-o.t0-.62)/3))*(1+pouls(o.t0+.6)+pouls(o.t2)+pouls(o.t3));
 if(e===0)z=1;const X=F.x+(540-F.x)*e,Y=F.y+(o.y-dy0-F.y)*e;
 cam.style.transform=e?`translate(${X-F.x*z}px,${Y-F.y*z}px) scale(${z})`:'';
 document.querySelectorAll(o.estompe).forEach(n=>{if(e)n.style.opacity=(1-cl((u-.35)/.4))*(n.dataset.o||1)});
 const pop=(n,a)=>{const q=res(cl((t-a)/.45));n.style.opacity=t>=a?1:0;n.style.transform=`scale(${.6+.4*q})`};pop(A,o.t0+.72);pop(B,o.t2);
 const r=cl((t-o.t0-.72)/.5);rond.style.strokeDashoffset=1-(1-(1-r)**2);rond.style.opacity=r>0?1:0};
})();
