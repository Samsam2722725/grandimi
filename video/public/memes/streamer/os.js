import * as T from 'three';import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
const W=480,H=716,R=new T.WebGLRenderer({canvas:document.getElementById('os'),antialias:true,alpha:true,preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(W,H,false);R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const S=new T.Scene();S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.55;
const C=new T.PerspectiveCamera(24,W/H,.1,60);C.position.set(0,3.3,13.6);C.lookAt(0,-.55,0);
const k=new T.DirectionalLight('#fff3e2',2.6);k.position.set(-4,6,6);k.castShadow=true;k.shadow.mapSize.set(1024,1024);Object.assign(k.shadow.camera,{left:-4,right:4,top:4,bottom:-4});k.shadow.bias=-.0008;k.shadow.normalBias=.02;S.add(k);const rl=new T.DirectionalLight('#bfe4ff',1.3);rl.position.set(5,2,-3);S.add(rl);
let g=1234567;const al=()=>(g=(g*16807)%2147483647)/2147483647;
function tex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;return t}
// os spongieux : alvéoles irrégulières
const sp=tex(1024,1024,(x,w,h)=>{x.fillStyle='#e9c9a2';x.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const a=al()*w,b=al()*h,r=3+al()*9;x.fillStyle=`rgba(${150+al()*50|0},${62+al()*40|0},${50+al()*25|0},${.45+al()*.45})`;x.beginPath();x.ellipse(a,b,r*.75,r*1.5,(al()-.5)*.7,0,7);x.fill();x.strokeStyle='rgba(255,236,208,.55)';x.lineWidth=1.6;x.stroke()}});
const peau=tex(1024,1024,(x,w,h)=>{x.fillStyle='#ecdcc0';x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){x.strokeStyle=`rgba(${150+al()*60|0},${115+al()*50|0},${75+al()*40|0},${al()*.13})`;x.lineWidth=.6+al()*2;const a=al()*w,b=al()*h;x.beginPath();x.moveTo(a,b);x.lineTo(a+(al()-.5)*12,b+20+al()*90);x.stroke()}});
const os=new T.MeshPhysicalMaterial({map:peau,bumpMap:peau,bumpScale:1.2,roughness:.52,clearcoat:.25,clearcoatRoughness:.5,side:T.DoubleSide});
const cs=new T.MeshStandardMaterial({map:sp,bumpMap:sp,bumpScale:3,roughness:.8,side:T.DoubleSide});
const cort=new T.MeshStandardMaterial({color:'#f3e6cd',roughness:.55,side:T.DoubleSide});
const cv=document.createElement('canvas');cv.width=1024;cv.height=256;const cc=cv.getContext('2d'),ct=new T.CanvasTexture(cv);ct.colorSpace=T.SRGBColorSpace;
const pc=new T.MeshPhysicalMaterial({color:'#4cc3e6',roughness:.22,clearcoat:.8,clearcoatRoughness:.2,side:T.DoubleSide,emissive:'#0a86b5',emissiveIntensity:.25}),pf=new T.MeshStandardMaterial({map:ct,roughness:.45,side:T.DoubleSide,emissive:'#ffffff',emissiveMap:ct,emissiveIntensity:.18});
const art=new T.MeshPhysicalMaterial({color:'#cfe6ee',roughness:.16,clearcoat:1,clearcoatRoughness:.12,side:T.DoubleSide});
const c0=.18,o=.92,G=new T.Group();G.scale.set(1.22,1,.95);S.add(G);
const v=(a)=>a.map(q=>new T.Vector2(q[0],q[1]));
const cour=(P,n=60)=>new T.SplineCurve(v(P)).getPoints(n);
function tour(P,m){const b=new T.Mesh(new T.LatheGeometry(P,120,c0+o,Math.PI*2-2*o),m);b.castShadow=b.receiveShadow=true;return b}
function face(P,m,uv){const s=new T.Shape(P),a=new T.Group();for(const f of[c0-o,c0+o]){const q=new T.ShapeGeometry(s,4),pp=q.attributes.position,u=q.attributes.uv;for(let i=0;i<pp.count;i++){const[x,y]=uv(pp.getX(i),pp.getY(i));u.setXY(i,x,y)}q.rotateY(f-Math.PI/2);const b=new T.Mesh(q,m);b.receiveShadow=true;a.add(b)}return a}
const uS=(x,y)=>[x/2.2,y/2.2];
// diaphyse + métaphyse (sommet à y=0)
const prof=cour([[.6,-7],[.6,-4],[.63,-2.6],[.78,-1.7],[1.04,-.85],[1.3,-.3],[1.36,-.03]]);
const dia=new T.Group();dia.add(tour([...prof,new T.Vector2(0,0)],os));
const inn=prof.map(q=>new T.Vector2(Math.max(.02,q.x-(q.y<-1.6?.2:.09)),q.y));
dia.add(face([new T.Vector2(0,-7),...inn,new T.Vector2(0,0)],cs,uS));dia.add(face([...prof,...inn.slice().reverse()],cort,uS));G.add(dia);
// épiphyse (base à y=0)
const ep=cour([[1.36,.02],[1.47,.2],[1.5,.42],[1.38,.68],[1.05,.8]],40);const e2=[...ep,...cour([[1.05,.8],[.6,.72],[.25,.8],[0,.86]],20)];
const epi=new T.Group();epi.add(tour([new T.Vector2(0,0),...ep],os));const ei=e2.map(q=>new T.Vector2(Math.max(0,q.x-.09),Math.max(.02,q.y-.08)));
epi.add(face([new T.Vector2(0,0.01),new T.Vector2(1.27,.01),...ei],cs,uS));epi.add(face([new T.Vector2(1.27,0),...e2,...ei.slice().reverse()],cort,uS));
const ha=[...cour([[1.42,.62],[1.3,.79],[1.05,.86],[.6,.78],[.25,.86],[0,.92]],40)],hb=ha.map(q=>new T.Vector2(q.x*.985,q.y-.11));epi.add(tour(ha,art));epi.add(face([...ha,...hb.slice().reverse()],art,uS));G.add(epi);
// cartilage de croissance (hauteur 1, mise à l'échelle)
const pl=new T.Group(),pp=[[1.34,0],[1.39,.2],[1.41,.5],[1.39,.8],[1.34,1]];pl.add(tour(cour(pp,20),pc));pl.add(face([new T.Vector2(0,0),...cour(pp,20),new T.Vector2(0,1)],pf,(x,y)=>[x/1.41,y]));G.add(pl);
const som=new T.Mesh(new T.PlaneGeometry(9,9),new T.ShadowMaterial({opacity:0}));
function cellules(t,ou){const w=1024,h=256,gr=cc.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#bdeefb');gr.addColorStop(.5,'#63cdea');gr.addColorStop(1,'#2a9cc4');cc.fillStyle=gr;cc.fillRect(0,0,w,h);
 for(let i=0;i<34;i++)for(let j=-1;j<10;j++){const f=((j+(t*1.5+i*.37)%1))/9,y=f*h,r=.35+f*.9;cc.fillStyle=`rgba(12,78,112,${.35+.4*f})`;cc.beginPath();cc.ellipse(15+i*30.3+3*Math.sin(i*9+j),y,11,3+7*r,0,0,7);cc.fill();cc.fillStyle='rgba(225,250,255,.75)';cc.beginPath();cc.ellipse(13+i*30.3,y-1,3.4,1.5+2.4*r,0,0,7);cc.fill()}
 if(ou<.35){cc.fillStyle=`rgba(190,30,30,${(1-ou/.35)*.95})`;cc.fillRect(0,0,w,h)}ct.needsUpdate=true}
const A=new T.Color('#4cc3e6'),Bc=new T.Color('#c22a2a'),E1=new T.Color('#0a86b5'),E2=new T.Color('#7a0000');
window.os3d=(t,ou,cr)=>{const h=.055+.5*ou,y=-.75+cr*.62;dia.position.y=y;pl.position.y=y;pl.scale.y=h;epi.position.y=y+h;const q=Math.min(1,ou/.35);pc.color.copy(Bc).lerp(A,q);pc.emissive.copy(E2).lerp(E1,q);pc.emissiveIntensity=.25+.15*Math.sin(t*5)*ou;cellules(t,ou);G.rotation.y=.1*Math.sin(t*.55)-.04;R.render(S,C);
 const pt=new T.Vector3(-1.6,y+h/2,.45).project(C);return[(pt.x+1)/2*W,(1-pt.y)/2*H]};
