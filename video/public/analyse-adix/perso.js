import * as THREE from 'three';import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
let vert,r,s,o,B={},rest={},mesh=[],env,cam,kl,sol,fond,fondCv;
const W=1080,H=1920;
function tex(u,srgb){const t=new THREE.TextureLoader().load(u);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
window.init=async()=>{
 const m=new THREE.LoadingManager();m.setURLModifier(u=>u.startsWith('/av/')?u:u.replace(/.*[\\/]/,'/av/10/').replace(/\.tga/i,'.png'));m.addHandler(/\.(tga|png)$/i,new THREE.TextureLoader(m));
 const fin=new Promise(k=>m.onLoad=k);o=await new FBXLoader(m).loadAsync('/av/10/f.fbx');await fin;
 r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(W,H);r.toneMapping=THREE.ACESFilmicToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setClearColor(0,0);
 document.getElementById('gl').appendChild(r.domElement);s=new THREE.Scene();env=new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;s.environment=env;
 const pr=n=>'/av/10/m024_'+n+'.png';const jobs=[];
 o.traverse(x=>{if(x.isBone){B[x.name]=x;}
  if(x.isMesh){mesh.push(x);x.frustumCulled=false;x.castShadow=x.receiveShadow=true;const L=[].concat(x.material);
   const nw=L.map(q=>{const n=q.name.toLowerCase();const tete=n.includes('head'),op=n.includes('opacity');
    const p=new THREE.MeshPhysicalMaterial({map:op?q.map:tex(pr(tete?'head_color':'body_color'),1),normalMap:op?null:tex(pr(tete?'head_normal':'body_normal')),roughness:tete?.62:.85,normalScale:new THREE.Vector2(.9,.9),side:op?THREE.DoubleSide:THREE.FrontSide});
    if(op){p.map=tex(pr('opacity_color'),1);p.transparent=true;p.alphaTest=.12;p.depthWrite=true;p.roughness=.75;p.color.set(0xbbaaa0)}
    if(tete){p.specularIntensity=.45}else if(!op){p.sheen=.4;p.sheenColor=new THREE.Color(0x884444);p.sheenRoughness=.7}
    p.name=n;return p});x.material=Array.isArray(x.material)?nw:nw[0]}});
 s.add(o);o.updateMatrixWorld(true);for(const k in B)rest[k]=B[k].quaternion.clone();
 kl=new THREE.SpotLight(0xfff1e4,1);kl.castShadow=true;kl.shadow.mapSize.set(2048,2048);kl.shadow.bias=-.0006;kl.shadow.normalBias=.6;kl.shadow.radius=5;s.add(kl,kl.target);kl.decay=0;vert=new THREE.PointLight(0xa8ff00,0,130,1.2);s.add(vert);kl.angle=.7;kl.penumbra=.8;
 const rim=new THREE.DirectionalLight(0xff7a3a,1.5);rim.position.set(-140,220,-160);s.add(rim);const rim2=new THREE.DirectionalLight(0x6f8cff,.9);rim2.position.set(180,200,-120);s.add(rim2);
 sol=new THREE.Mesh(new THREE.PlaneGeometry(900,900),new THREE.ShadowMaterial({opacity:.55}));sol.rotation.x=-Math.PI/2;sol.receiveShadow=true;s.add(sol);
 cam=new THREE.PerspectiveCamera(30,W/H,5,3000);chambre();
 await new Promise(k=>setTimeout(k,1500));
 return JSON.stringify({mat:mesh.map(x=>[].concat(x.material).map(q=>q.name)),morph:Object.keys(mesh[0].morphTargetDictionary||{})})};
// oriente un os pour que son enfant pointe dans une direction du monde
function vise(b,e,dir){o.updateMatrixWorld(true);const a=B[b].getWorldPosition(V()),c=B[e].getWorldPosition(V()),d=c.sub(a).normalize();const q=Q().setFromUnitVectors(d,V(...dir).normalize());const pw=B[b].parent.getWorldQuaternion(Q()),w=B[b].getWorldQuaternion(Q());B[b].quaternion.copy(pw.invert().multiply(q).multiply(w))}
function tourneM(b,axe,a){o.updateMatrixWorld(true);const pw=B[b].parent.getWorldQuaternion(Q()),w=B[b].getWorldQuaternion(Q());B[b].quaternion.copy(pw.invert().multiply(Q().setFromAxisAngle(V(...axe).normalize(),a)).multiply(w))}
function plie(b,a){B[b].quaternion.multiply(Q().setFromAxisAngle(V(0,0,1),a))}
const P='Bip01_';
window.pose=(g)=>{ // g: doigt null | {c:'L'|'R', up:[..],av:[..],tw}, tete:[lacet,tangage,roulis], corps lacet
 for(const k in rest)B[k].quaternion.copy(rest[k]);o.rotation.y=g.corps||0;
 const rot=([x,y,z])=>{const a=g.corps||0;return[x*Math.cos(a)+z*Math.sin(a),y,-x*Math.sin(a)+z*Math.cos(a)]};
 tourneM(P+'Spine1',[1,0,0],.012*Math.sin((g.t||0)*2.1));tourneM(P+'Spine2',[0,0,1],.01*Math.sin((g.t||0)*1.3));
 for(const c of['L','R']){const sx=c=='L'?1:-1,d=g.doigt&&g.doigt.c==c?g.doigt:null;
  vise(P+c+'_UpperArm',P+c+'_Forearm',rot(d?d.up:[sx*.2,-1,.02]));vise(P+c+'_Forearm',P+c+'_Hand',rot(d?d.av:[sx*.09,-1,.16]));
  if(d){vise(P+c+'_Hand',P+c+'_Finger2',rot(d.main||d.av));if(d.tw){const f=V(...rot(d.main||d.av));tourneM(P+c+'_Hand',f.toArray(),d.tw)}
   for(const f of[2,3,4])for(const[i,a]of[['',1.35],['1',1.6],['2',1.1]])plie(P+c+'_Finger'+f+i,a);plie(P+c+'_Finger0',.35);plie(P+c+'_Finger01',.5);plie(P+c+'_Finger02',.7);plie(P+c+'_Finger1',.05)}
  else for(const f of[1,2,3,4])for(const i of['','1','2'])plie(P+c+'_Finger'+f+i,.28)}
 const[l,t2,ro]=g.tete||[0,0,0];tourneM(P+'Neck',[0,1,0],l*.4);tourneM(P+'Head',[0,1,0],l*.6);tourneM(P+'Head',rot([1,0,0]),t2);tourneM(P+'Head',rot([0,0,1]),ro);
 for(const x of mesh){const D=x.morphTargetDictionary;if(!D)continue;x.morphTargetInfluences.fill(0);for(const k in g.mor||{})if(D[k]!=null)x.morphTargetInfluences[D[k]]=g.mor[k]}
};
window.rendu=(c)=>{cam.fov=c.fov||30;cam.position.set(...c.pos);cam.lookAt(...c.vers);cam.updateProjectionMatrix();s.environmentIntensity=c.env??.38;kl.intensity=c.cle??2.6;kl.position.set(...(c.lum||[70,250,190]));kl.target.position.set(...c.vers);sol.visible=!!c.sol;vert.intensity=c.vert?c.vert[3]:0;if(c.vert)vert.position.set(c.vert[0],c.vert[1],c.vert[2]);r.toneMappingExposure=c.expo??1.05;s.visible=true;r.setClearColor(0,0);r.render(s,cam)};
// ---- chambre en 3D, rendue une fois par plan puis floutée
function chambre(){fond=new THREE.Scene();const M=(c,ro=.9,e)=>new THREE.MeshStandardMaterial({color:c,roughness:ro,emissive:e||0,emissiveIntensity:e?1:0});
 const bx=(w,h,d,x,y,z,m,ry=0)=>{const g=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);g.position.set(x,y,z);g.rotation.y=ry;g.castShadow=g.receiveShadow=true;fond.add(g);return g};
 const mur=M(0x5b5a62),bois=M(0x4a3323,.6),noir=M(0x141417,.5),tissu=M(0x2b3042,1);
 bx(700,420,6,0,180,-190,mur);bx(6,420,700,-230,180,0,mur);bx(6,420,700,250,180,0,mur);bx(700,6,900,0,-3,0,M(0x3a2c22,.55));bx(700,6,700,0,300,0,M(0x77767c));
 bx(150,34,210,-150,20,-80,bois);bx(144,22,204,-150,46,-80,tissu);bx(110,16,40,-150,62,-160,M(0xb9b9c4,1));bx(150,60,8,-150,50,-184,bois);
 bx(130,5,60,170,75,-150,bois);for(const x of[110,230])bx(5,75,55,x,37,-150,bois);bx(86,50,4,170,108,-168,noir);bx(80,44,1,170,108,-165.5,M(0x111111,.4,0xff6a2b));bx(50,3,18,170,79,-135,noir);
 bx(46,60,46,150,40,-90,noir,.4);bx(44,70,8,146,90,-68,noir,.4);
 bx(120,4,24,-20,205,-178,bois);[[0x8a2f2f,22],[0x2f5b8a,28],[0xc9a23a,20],[0x3c7a52,26],[0x7a4a8a,24],[0xb0562c,30]].forEach(([c,h],i)=>bx(7,h,16,-64+i*9,207+h/2,-178,M(c)));const bal=new THREE.Mesh(new THREE.SphereGeometry(11,32,24),M(0xd9682a,.8));bal.position.set(24,218,-176);fond.add(bal);
 bx(62,86,2,-140,190,-186,M(0x20222c));bx(54,78,1,-140,190,-184.5,M(0x9a3b2a));bx(48,64,2,95,185,-186,M(0x20222c));bx(42,58,1,95,185,-184.5,M(0x2f4e7d));
 bx(500,3,3,0,288,-184,M(0,1,0xff7a35));bx(3,3,500,-225,288,0,M(0,1,0xff7a35));
 const l1=new THREE.PointLight(0xff8a45,60000);l1.position.set(-60,275,-150);const l2=new THREE.PointLight(0xffe2c4,110000);l2.position.set(40,270,60);const l3=new THREE.PointLight(0x5878ff,45000);l3.position.set(220,150,-40);l2.castShadow=true;fond.add(l1,l2,l3,new THREE.HemisphereLight(0x8a90a8,0x4a3c30,1.6))}
window.decor=(c,flou)=>{const k=new THREE.PerspectiveCamera(c.fov||30,W/H,5,3000);k.position.set(...c.pos);k.lookAt(...c.vers);r.toneMappingExposure=c.fexpo??.7;r.setClearColor(0,1);r.render(fond,k);const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.filter=`blur(${flou}px)`;x.drawImage(r.domElement,-30,-50,W+60,H+100);r.setClearColor(0,0);return cv};
