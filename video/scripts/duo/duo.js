
// ---------- salon (vidéo A) ----------
function salon(){const g=new T.Group(),M=(c,r=.8,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),b=(w,h,d,x,y,z,m,r=.01)=>{const k=new T.Mesh(new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2.1,h/2.1,d/2.1)),m);k.position.set(x,y,z);k.castShadow=k.receiveShadow=true;g.add(k);return k};
 S.background=new T.Color('#d9cdbd');S.fog=new T.Fog('#d9cdbd',6,16);S.environmentIntensity=.55;
 const mur=M('#efe2cf',.95),bl=M('#f7f3ec',.6),pl=(w,h,x,y,z,ry,rx,m)=>{const k=new T.Mesh(new T.PlaneGeometry(w,h),m);k.position.set(x,y,z);k.rotation.set(rx,ry,0);k.receiveShadow=true;g.add(k);return k};
 pl(5,3.2,-.3,1.6,-3.9,0,0,mur);pl(9,3.2,-1.9,1.6,0,Math.PI/2,0,mur);pl(9,3.2,1.25,1.6,0,-Math.PI/2,0,mur);pl(5,9,-.3,3.05,0,0,Math.PI/2,bl);
 const pq=cv(1024,2048,(x,w,h)=>{x.fillStyle='#8a5a30';x.fillRect(0,0,w,h);const L=256,l=64;let q=7;const rd=()=>(q=(q*16807)%2147483647)/2147483647;for(let a=-6;a<14;a++)for(let c=-10;c<44;c++)for(const s of[0,1]){x.save();x.translate(a*L*.7071*2*.5*2-0,c*l*1.4142);x.rotate(s?-Math.PI/4:Math.PI/4);if(s)x.translate(0,0);const k=Math.round(rd()*26);x.fillStyle=`rgb(${176+k},${118+k*.8},${66+k*.6})`;s?x.fillRect(0,0,L-3,l-3):x.fillRect(-L,0,L-3,l-3);x.strokeStyle='rgba(80,45,15,.13)';x.lineWidth=2;for(let i=0;i<4;i++){const y=8+rd()*46,x0=s?6:-L+6;x.beginPath();x.moveTo(x0,y);x.bezierCurveTo(x0+80,y+rd()*8-4,x0+160,y+rd()*8-4,x0+235,y);x.stroke()}x.restore()}});pq.wrapS=pq.wrapT=T.RepeatWrapping;pq.repeat.set(1.7,1.5);
 pl(5,9,-.3,0,0,0,-Math.PI/2,new T.MeshStandardMaterial({map:pq,roughness:.38,metalness:.05}));
 b(3.4,.14,.03,-.3,.07,-3.88,bl);for(const x of[-1.885,1.235])b(.03,.14,8,x,.07,0,bl);b(3.4,.07,.07,-.3,3.0,-3.86,bl,.03);for(const x of[-1.86,1.21])b(.07,.07,8,x,3.0,0,bl,.03);
 // porte ouverte à droite, moulures
 for(const z of[-2.6]){b(.05,2.25,1.05,1.225,1.125,z,bl);b(.02,2.1,.86,1.2,1.05,z,M('#d9c7ad',.9))}b(.62,2.08,.04,.93,1.05,-3.05,bl,.01).rotation.y=-.55;
 for(const y of[.55,1.5]){const m=b(.36,y<1?.6:.85,.02,.93,y,-3.02,M('#ebe5da',.7),.01);m.rotation.y=-.55}
 // cheminée et miroir
 const ma=M('#c9958a',.35),or=M('#b98a3e',.35,.7);b(.95,.1,.34,-1.1,1.02,-3.7,ma,.02);for(const x of[-1.48,-.72])b(.16,.98,.28,x,.49,-3.72,ma,.02);b(.62,.8,.05,-1.1,.42,-3.82,M('#2b2320',.9));b(.86,1.25,.05,-1.1,1.78,-3.86,or,.03);b(.74,1.12,.03,-1.1,1.78,-3.835,M('#cfd8dc',.08,.6),.02);
 // livres et vase
 ['#ff6a1a','#33415c','#e8d9bf','#7a9e9f'].forEach((c,i)=>b(.2,.035,.15,-.86,1.09+i*.036,-3.68,M(c,.7),.005));
 const feu=(x,z,h,k)=>{const p=new T.Mesh(new T.CylinderGeometry(.15*k,.11*k,.28*k,28),M('#f4f1ea',.4));p.position.set(x,.14*k,z);p.castShadow=true;g.add(p);for(let i=0;i<26;i++){const a=i*2.4,l=h*(.65+.35*((i*.618)%1)),in_=.18+.5*((i*.37)%1),pts=[];for(let j=0;j<=8;j++){const u=j/8;pts.push(V(Math.cos(a)*in_*l*u*u*.8,.26*k+l*u*(1-.28*u*in_),Math.sin(a)*in_*l*u*u*.8))}const ge=new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,.016*k,5);const P=ge.attributes.position;for(let q=0;q<P.count;q++){const u=Math.floor(q/6)/14,c=new T.CatmullRomCurve3(pts).getPoint(u),f=Math.sin(Math.PI*Math.min(1,u*.93+.07))*1.7+.05;P.setXYZ(q,c.x+(P.getX(q)-c.x)*f*1.5,c.y+(P.getY(q)-c.y)*f*.5,c.z+(P.getZ(q)-c.z)*f*1.5)}ge.computeVertexNormals();const m=new T.Mesh(ge,M(['#3f7a43','#4f8f4c','#2f6638'][i%3],.6));m.position.set(x,0,z);m.castShadow=true;g.add(m)}};
 feu(.86,-1.55,1.05,1);feu(-1.62,-2.75,.85,.9);
 // canapé arrondi et coussins
 const can=M('#e9dccb',.95),cq=(w,h,d,x,y,z,ry=0,m=can,r=.09)=>{const k=b(w,h,d,x,y,z,m,r);k.rotation.y=ry;return k};cq(.72,.3,1.5,-1.42,.24,-1.35);cq(.24,.62,1.6,-1.75,.36,-1.35);cq(.72,.46,.22,-1.42,.3,-.55);cq(.72,.46,.22,-1.42,.3,-2.15);cq(.34,.34,.13,-1.52,.52,-1.9,.5,M('#ff6a1a',.9),.06);cq(.34,.34,.13,-1.55,.52,-.85,1,M('#5e7a86',.9),.06);
 const tapis=new T.Mesh(new T.CircleGeometry(.95,60),M('#d8cbb8',1));tapis.rotation.x=-Math.PI/2;tapis.position.set(-.45,.004,-1.6);tapis.receiveShadow=true;g.add(tapis);
 // lampadaire
 const ab=new T.Mesh(new T.CylinderGeometry(.13,.2,.26,36,1,true),new T.MeshStandardMaterial({color:'#fff0d4',emissive:'#ffd59a',emissiveIntensity:.8,side:T.DoubleSide}));const lp=new T.PointLight('#ffcf94',1.6,3,1.6);lp.position.set(.32,1.55,-3.4);g.add(lp);
 const f=new T.DirectionalLight('#fff2dd',1.5);f.position.set(-2.2,3.2,3);g.add(f);g.add(new T.HemisphereLight('#fff6ea','#b98a5e',.75));return g}

let nuages,cornes,TT0;const cible=()=>({pos:[tel.position.x,tel.position.y+.117*tel.scale.x,tel.position.z+.36*tel.scale.x],vers:[tel.position.x,tel.position.y+.117*tel.scale.x,tel.position.z],f:37.4});
const extras=()=>{if(nuages)return;nuages=new T.Group();const m=new T.MeshStandardMaterial({color:'#ffffff',roughness:1,emissive:'#c9d6ff',emissiveIntensity:.35});const sp=new T.SphereGeometry(1,24,18);for(let i=0;i<5;i++){const n=new T.Group();[[0,0,0,.11],[.11,-.015,.01,.085],[-.12,-.02,0,.08],[.05,.06,-.02,.08],[-.05,.05,.01,.075],[.19,-.04,0,.055],[-.2,-.045,.01,.05],[.02,-.04,.05,.08]].forEach(([x,y,z,r])=>{const k=new T.Mesh(sp,m);k.position.set(x,y,z);k.scale.set(r*1.1,r*.85,r);n.add(k)});nuages.add(n)}S.add(nuages);
 cornes=new T.Group();const br=new T.MeshStandardMaterial({color:'#e0a050',roughness:.7}),nr=new T.MeshStandardMaterial({color:'#5a3318',roughness:.8});for(const s of[-1,1]){const c=new T.Mesh(new T.CylinderGeometry(.011,.015,.11,16),br);c.position.set(.065*s,.385,0);c.rotation.z=-.16*s;const q=new T.Mesh(new T.SphereGeometry(.023,20,16),nr);q.position.set(.074*s,.445,0);const o=new T.Mesh(new T.SphereGeometry(1,20,16),br);o.scale.set(.062,.026,.016);o.position.set(.215*s,.24,0);o.rotation.z=.35*s;cornes.add(c,q,o)}for(const c of cornes.children){c.renderOrder=11;c.material.transparent=true}cornes.visible=false;B.j.head.add(cornes)};
const env=t=>{const a=window.ENV||[],i=t*30,k=Math.floor(i);return mix(a[k]||0,a[k+1]||0,i-k)};
const nez=(P,x,y,z)=>{P.g.updateMatrixWorld(true);return P.j.head.localToWorld(V(x,y,z))};
const tient=(P,c,pz,k,ry)=>{ // téléphone face caméra dans une main
 const s=c=='L'?1:-1;tel.visible=true;tel.position.copy(pz);tel.scale.setScalar(k);tel.rotation.set(-.02,ry||0,0,'YXZ');P.bras(c,pz.clone().add(V((.078*k+.026)*s,-.14*k,-.055)),V(s,-.5,-.35),V(-.05*s,.62,.78),V(-.1*s,.78,-.62));P.main(c,[.62,.62,.62,.62,.35])};

// ================= A : « mon petit frère est plus grand que moi » =================
const TB=6.05,TA=8.15,TP=14.0,TZ=15.35,FA=18;
function sceneA(t){extras();nuages.visible=false;const xa=.185,sB=1.17;
 const w=p(t,TB,TA-TB),av=mix(w,io(w),.35),za=mix(-2.75,.03,av),dist=2.78*av,A0=.2,ph=dist/(2*A0)*Math.PI/sB,am=Math.min(1,w*7,(1-w)*7);
 const reg=io(p(t,7.75,.45))*(1-io(p(t,10.2,.45))),honte=io(p(t,11.35,.4)),fin=io(p(t,14.55,.45)),h=honte*(1-fin);
 // grand frère, devant
 debout(A,t,{x:xa,tx:mix(-.02,-.13,reg)+.5*h-.02*Math.sin(t*9)*h,ty:-.72*reg-.75*fin+.16*h,tz:-.06*h,pen:.13*h,ph:1});
 {const q=nez(A,.085,.13,.26),r=A.loc(.215,.675,.05);if(h>0){A.bras('L',r.lerp(q,h),V(.9,-.7,.1),V(mix(.1,-.78,h),mix(-1,.62,h),.02),V(mix(-.1,.55,h),mix(.1,.8,h),mix(1,.1,h)));A.main('L',[.12,.1,.12,.16,.1])}}
 const cl_=cligne(t%7.3);const dec=p(t,8.35,.3);A.visage({ferme:Math.max(cl_*(1-h),h),sourire:mix(mix(1,-.75,dec),.15,fin),large:.028,grand:.7*dec*(1-h),x:-.7*reg-.6*fin,y:.45*reg,triste:.6*dec*(1-fin),ouvert:.75*fin});
 // petit frère, derrière puis à côté
 const reB=io(p(t,8.1,.4))*(1-io(p(t,10.35,.4))),pat=io(p(t,12.75,.4)),rire=p(t,11.6,.3)*(1-p(t,14,.3));const o={x:mix(-.34,-.225,av),z:za,s:sB,tx:.22*reB+.12*pat*(1-p(t,14,.3))-.05*rire,ty:.62*reB+.5*pat*(1-io(p(t,13.95,.4))),ph:3,dy:-.018*am-.012*am*Math.cos(2*ph)+.006*rire*Math.sin(t*24),dx:.012*am*Math.sin(ph),tor:.1*am*Math.sin(ph)};
 for(const c of'LR'){const q=ph+(c=='L'?0:Math.PI);o['av'+c]=A0*Math.sin(q)*am;o['lev'+c]=.075*Math.max(0,Math.cos(q))*am;o['fl'+c]=(-.3*Math.max(0,Math.sin(q))+.45*Math.max(0,-Math.sin(q))*Math.max(0,Math.cos(q)+.4))*am}
 debout(B,t,o);
 if(am>0)for(const c of'LR'){const s=c=='L'?1:-1,q=Math.sin(ph+(c=='L'?Math.PI:0))*am;B.bras(c,B.loc(.2*s,.69+.03*Math.abs(q),.03+.17*q),V(.6*s,0,-1),V(.05*s,-1,.25+.5*q),V(-.1*s,.25,1));B.main(c,[.35,.42,.45,.5,.3])}
 if(pat>0){const tap=.028*Math.abs(Math.sin((t-13.1)*7.5))*p(t,13.1,.1)*(1-p(t,14.1,.2)),c=V(xa-.165,1.098+tap+.12*Math.sin(Math.PI*pat),.03),r=B.loc(.215,.675,.05);B.bras('L',r.lerp(c,pat),V(.1,-1,-.6),V(mix(.12,1,pat),mix(-1,-.12,pat),.05),V(-.05,.12,1));B.main('L',[.12,.12,.14,.18,.1])}
 B.visage({ferme:cligne((t+2)%8),sourire:mix(.35,1.1,p(t,7.3,.5)),large:.03,ouvert:1.0*rire*(.78+.22*Math.sin(t*24))+.4*p(t,14.6,.3),x:.5*reB+.4*pat*(1-p(t,14,.3))});
 // il sort le téléphone, la caméra plonge sur le nom
 const e=io(p(t,TP,.65)),z=io(p(t,TZ,.95));tel.visible=e>0;if(e>0){const a=B.loc(-.2,.62,-.02),c=B.loc(-.045,.885,.36);tient(B,'R',a.lerp(c,rb(e)),mix(.7,1.15,e),mix(1.2,0,e))}
 const f0={pos:[N(t,.9,1)*.005,1.05+N(t,1.1,3)*.005,3.3],vers:[N(t,1,5)*.003,1.36+N(t,.8,2)*.003,0]};const u=tel.visible?cible():f0;C.position.set(...mix3(f0.pos,u.pos,z));C.fov=37.4;C.updateProjectionMatrix();C.lookAt(...mix3(f0.vers,u.vers,z))}

// ================= B : « dis ça pour faire rager quelqu'un de plus grand que toi » =================
const PB=[0,2.78,6.2,8.08,10.68,12.18],FB=16.2;
function sceneB(t){extras();nuages.visible=false;cornes.visible=false;const n=PB.findLastIndex(x=>t>=x),d=t-PB[n],D=(PB[n+1]??FB)-PB[n],u=d/D,sB=1.34,b=env(t)*(1-p(t,13.3,.1));let va={ferme:cligne(t),sourire:.7,ouvert:b>.12?.25+.75*b:0},vb={ferme:cligne(t+1.3),sourire:.2};
 if(n==0){debout(A,t,{x:-.24,tx:-.02+.05*b,tz:.05*Math.sin(t*3)});const e=rb(p(d,.35,.4));A.bras('L',A.loc(mix(.215,.2,e),mix(.675,.93,e),mix(.05,.17,e)),V(.7,-1,-.3),V(mix(.12,.45,e),mix(-1,.2,e),mix(.12,.5,e)),V(mix(-.1,.8,e),mix(.1,.75,e),mix(1,-.2,e)));A.main('L',[e,e,e,e,0]);debout(B,t,{x:.2,z:-.12,s:sB,tx:.3*io(p(t,.9,.5)),ty:-.42*io(p(t,.9,.5)),ph:2});vb={ferme:cligne(t+1.3),sourire:mix(.7,-.3,p(t,1.4,.4)),x:-.4*p(t,.9,.5)};cam([0,1.15,mix(3.7,3.5,io(u))],[0,1.48,0],35,t)}
 if(n==1){// bonhomme gonflable
  const q=out(p(d,.35,.5)),T1=d*7.2;debout(A,t,{x:-.29,ry:.35,ty:.35,tx:-.3+.05*b});A.bras('L',A.loc(.17,.86,.24),V(.8,-1,-.2),V(.75,.35,.6),V(0,1,-.1));A.main('L',[0,.95,.95,.95,.3]);debout(B,t,{x:.17,z:-.1,s:sB,dy:-.05*q*(.5+.5*Math.sin(T1*2)),dx:.05*q*Math.sin(T1),ph:2});
  B.rot('spine',.14*q*Math.sin(T1*.9+1),0,.42*q*Math.sin(T1));B.rot('chest',.2*q*Math.sin(T1*1.1),.3*q*Math.sin(T1*.7),.5*q*Math.sin(T1-1));B.rot('neck',.2*q*Math.sin(T1*1.2),0,.3*q*Math.sin(T1-1.9));B.rot('head',.15*q*Math.sin(T1*1.3),0,.35*q*Math.sin(T1-2.6));B.g.updateMatrixWorld(true);
  for(const c of'LR'){const s=c=='L'?1:-1,k=B.j['sh'+c].getWorldPosition(V(0,0,0)),a=Math.PI/2-s*(.65+.75*Math.sin(T1*1.15+s*1.4)),l=.5,r=B.loc(.215*s,.675,.05);const tg=k.clone().add(V(Math.cos(a)*l,Math.sin(a)*l,.1*Math.sin(T1*1.6+s)));const a2=a+s*.9*Math.sin(T1*1.15+s*1.4-1.3);B.bras(c,r.lerp(tg,q),V(Math.sin(T1+s),-.3,-.5),V(mix(.12*s,Math.cos(a2),q),mix(-1,Math.sin(a2),q),.15),V(-.2*s,.1,1));B.main(c,[.1,.05,.08,.15,.1])}
  vb={grand:1,sourire:1.2,ouvert:q*.95,large:.034};cam([0,1.15,mix(3.55,3.45,u)],[0,1.48,0],36,t)}
 if(n==2){// les nuages
  nuages.visible=true;debout(A,t,{x:-.29,tx:-.62+.05*b,ty:.5,ry:.15});A.bras('L',A.loc(.17,1.1,.2),V(1,-.6,-.2),V(-.35,1,-.1),V(-.5,.3,-.9));A.main('L',[.15,.15,.18,.22,.1]);const s=Math.max(0,Math.sin(d*11))*p(d,.7,.2);debout(B,t,{x:.17,z:-.1,s:sB,tx:-.3-.12*s,ty:.12*Math.sin(d*2),dy:.012*s,ph:2});vb={ferme:.92*p(d,.35,.25),sourire:.9,large:.026};
  [[.17,1.61,.17,1.05],[-.16,1.86,-.25,1.1],[.47,1.8,-.2,1.15],[.05,2.1,-.35,1.25],[.42,1.52,.12,.72]].forEach(([x,y,z,k],i)=>{const o=nuages.children[i];o.position.set(x+.05*Math.sin(d*.9+i*2)-.035*(i==0?s:0),y+.012*Math.sin(d*1.7+i),z);o.scale.setScalar(k*(.6+.4*rb(p(d,.03*i,.3)))*1.0)});const z=io(p(d,.12,.75));cam(mix3([0,1.15,3.5],[.03,1.55,2.75],z),mix3([0,1.48,0],[.03,1.78,0],z),36,t)}
 if(n==3){// la girafe
  const g=rb(p(d,.55,.6)),c=.03*Math.sin(d*3.2);cornes.visible=g>.05;cornes.scale.setScalar(Math.max(.01,g));debout(A,t,{x:-.29,ry:.25,tx:-.2-.2*g+.05*b,ty:.4});const m=.02*Math.sin(d*8);A.bras('L',A.loc(.2,.83,.24),V(.8,-1,-.2),V(.75,.15,.65),V(.6,.1,-.7));A.main('L',[.15+m,.15,.18,.2,.15]);debout(B,t,{x:.17,z:-.1,s:sB,tx:.28*g,ty:-.5*g,tz:c,ph:2});B.j.neck.position.y+=.07*g;B.j.head.position.y+=.3*g;B.rot('neck',.06*g,0,c*1.5);B.g.updateMatrixWorld(true);const mk=d*13;vb={ferme:cligne(t+1.3),sourire:-.35,grand:.5,large:.028+.008*Math.sin(mk)*g,ouvert:0,x:-.4*g,y:-.3*g};cam([.0,mix(1.15,1.4,io(p(d,.5,.7))),mix(3.5,4.3,io(p(d,.5,.7)))],[0,mix(1.48,1.9,io(p(d,.5,.7))),0],36,t)}
 if(n==4){// « petit »
  const e=io(p(d,.1,.45));debout(A,t,{x:-.24,ty:.35,tx:-.25+.05*b,ry:.1});debout(B,t,{x:.21,z:-.08,s:sB,pen:.45*e,tx:-.05*e,ty:-.4*e,ry:-.3*e,ph:2,dy:.006*Math.sin(t*22)});const k=nez(A,0,.35,0);const v=.03*Math.sin(d*12);B.bras('R',B.loc(-.215,.675,.05).lerp(k.clone().add(V(.13,.1+v,.03)),e),V(-.2,-1,-.6),V(mix(-.12,-1,e),mix(-1,-.25,e),.05),V(0,.1,1));B.main('R',[.1,.1,.12,.15,.1]);for(const c of'LR'){const s=c=='L'?1:-1;A.bras(c,A.loc(.15*s,.76,.03),V(s,-.1,-.5),V(-.75*s,-.5,.3),V(.1*s,.6,.6));A.main(c,[.5,.5,.5,.5,.3])}va={ferme:.28,sourire:b>.12?-.2:-.7,ouvert:b>.12?.25+.75*b:0,x:.4,y:.3};vb={sourire:1.2,ferme:.35,ouvert:1.0*(.78+.22*Math.sin(t*22)),x:-.5,y:-.4};cam([-.02,1.15,3.2],[0,1.5,0],36,t)}
 if(n==5){// il sort le téléphone, puis zoom sur le nom
  const e=rb(p(d,.02,.42)),z=io(p(t,13.95,.9)),c=p(d,.45,.3);debout(A,t,{x:-.17,tx:.0,tz:.06*Math.sin(t*4)*(1-z)});const pz=A.loc(mix(-.1,.03,e),mix(.62,.83,e),mix(.05,.37,e));debout(B,t,{x:.23,z:-.12,s:sB,pen:.22*c,tx:.12*c,ty:-.45*c,ry:-.2*c,ph:2});tient(A,'R',pz,mix(.8,1.45,cl(e)),mix(-1,0,cl(e)));for(const q of'LR'){const s=q=='L'?1:-1,k=nez(B,.19*s,.1,.1);B.bras(q,B.loc(.215*s,.675,.05).lerp(k,io(c)),V(s,-.6,0),V(mix(.12*s,-.1*s,c),mix(-1,1,c),.05),V(-.2*s,.1,mix(1,-1,c)));B.main(q,[.1,.1,.12,.15,.1])}va={ferme:cligne(t),sourire:1.2,large:.03,ouvert:b>.12?.25+.75*b:0};vb={grand:1.6*c,sourire:0,ouvert:1.1*c,x:-.5*c,y:-.6*c};const f0=[[0,1.15,3.3],[.02,1.49,0]],k=cible();cam(mix3(f0[0],k.pos,z),mix3(f0[1],k.vers,z),mix(36,37.4,z),t,.003*(1-z))}
 A.visage(va);B.visage(vb)}
window.seek=(t,k)=>{B.g.visible=true;tel.visible=false;pts.visible=false;halo.intensity=0;A.radio(0);B.radio(0);A.lum({});B.lum({});lampe.intensity=k=='A'?.15:.55;k=='A'?sceneA(t):sceneB(t);R.render(S,C)};
