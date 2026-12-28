// Décors 3D (unité : le centimètre). Trois lieux : mur à toise, parc, chambre.
import * as T from 'three';
let graine = 7;
const R = (a = 1, b) => { graine = (graine * 16807) % 2147483647; const r = graine / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, rx = 1, ry = 1) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
const M = (color, o = {}) => new T.MeshLambertMaterial({ color, ...o });
const trait = new T.LineBasicMaterial({ color: 0x1a1210, transparent: true, opacity: .55 });
function boite(g, w, h, d, x, y, z, mat, o = {}) {
  const geo = new T.BoxGeometry(w, h, d), m = new T.Mesh(geo, mat);
  m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx;
  m.castShadow = o.ombre !== false; m.receiveShadow = true; g.add(m);
  if (o.bord !== false) m.add(new T.LineSegments(new T.EdgesGeometry(geo), trait));
  return m;
}
const cyl = (g, r1, r2, h, x, y, z, mat, o = {}) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, h, o.n || 18), mat); m.position.set(x, y, z); if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx; m.castShadow = o.ombre !== false; m.receiveShadow = true; g.add(m); return m; };
const boule = (g, r, x, y, z, mat, o = {}) => { const m = new T.Mesh(new T.SphereGeometry(r, 28, 18), mat); m.position.set(x, y, z); if (o.s) m.scale.set(...o.s); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
const plan = (g, w, h, x, y, z, mat, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; m.receiveShadow = o.recoit !== false; g.add(m); return m; };

const parquet = () => tex(toile(2048, 2048, (c, w, h) => {
  const n = 9, ph = h / n;
  for (let i = 0; i < n; i++) {
    let x = -R(500);
    while (x < w) {
      const L = R(620, 1100), t = R(-14, 14);
      c.fillStyle = `rgb(${176 + t},${112 + t * .8},${66 + t * .6})`; c.fillRect(x, i * ph, L, ph);
      for (let k = 0; k < 46; k++) { c.strokeStyle = `rgba(${R() > .5 ? '92,48,22' : '222,160,104'},${R(.05, .2)})`; c.lineWidth = R(1, 4); const y = i * ph + R(ph); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + L * .3, y + R(-9, 9), x + L * .6, y + R(-9, 9), x + L, y + R(-4, 4)); c.save(); c.beginPath(); c.rect(x, i * ph, L, ph); c.clip(); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + L * .3, y + R(-12, 12), x + L * .6, y + R(-12, 12), x + L, y); c.stroke(); c.restore(); }
      if (R() > .6) { c.fillStyle = 'rgba(70,34,16,.6)'; c.beginPath(); c.ellipse(x + R(80, L - 80), i * ph + R(50, ph - 50), 17, 8, 0, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(48,22,10,.85)'; c.fillRect(x, i * ph, 5, ph); x += L;
    }
    c.fillStyle = 'rgba(48,22,10,.85)'; c.fillRect(0, i * ph, w, 6); c.fillStyle = 'rgba(255,205,150,.22)'; c.fillRect(0, i * ph + 6, w, 4);
  }
}), 1, 1);
const affiche = fond => tex(toile(512, 720, (c, w, h) => {
  if (fond === 'espace') {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#120d33'); g.addColorStop(1, '#2b1c55'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${R(.2, .9)})`; c.beginPath(); c.arc(R(w), R(h * .8), R(1, 3), 0, 7); c.fill(); }
    c.fillStyle = '#ff9d3c'; c.beginPath(); c.arc(380, 130, 62, 0, 7); c.fill(); c.strokeStyle = '#ffd9a8'; c.lineWidth = 9; c.beginPath(); c.ellipse(380, 130, 104, 22, -.35, 0, 7); c.stroke();
    // fusée
    c.save(); c.translate(215, 350); c.rotate(.6); c.fillStyle = '#f2f0f6'; c.beginPath(); c.moveTo(0, -120); c.quadraticCurveTo(62, -40, 40, 80); c.lineTo(-40, 80); c.quadraticCurveTo(-62, -40, 0, -120); c.fill();
    c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(40, 30); c.lineTo(84, 100); c.lineTo(38, 80); c.moveTo(-40, 30); c.lineTo(-84, 100); c.lineTo(-38, 80); c.fill();
    c.fillStyle = '#35508f'; c.beginPath(); c.arc(0, -20, 21, 0, 7); c.fill(); c.fillStyle = '#ffb53c'; c.beginPath(); c.moveTo(-24, 84); c.quadraticCurveTo(0, 210, 24, 84); c.fill(); c.restore();
    c.fillStyle = '#fff'; c.font = '74px Anton'; c.textAlign = 'center'; c.fillText('ZÉRO GRAVITÉ', w / 2, 650);
  } else {
    c.fillStyle = '#e9c08d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ee4a22'; c.beginPath(); c.arc(256, 270, 128, 0, 7); c.fill();
    c.fillStyle = '#20303a'; c.beginPath(); c.moveTo(0, 720); c.lineTo(0, 560); c.lineTo(190, 260); c.lineTo(300, 420); c.lineTo(372, 330); c.lineTo(512, 560); c.lineTo(512, 720); c.fill();
    c.fillStyle = '#f4ece0'; c.beginPath(); c.moveTo(190, 260); c.lineTo(232, 322); c.lineTo(196, 346); c.lineTo(150, 324); c.fill();
  }
}));
export const toise = () => toile(300, 1500, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#d9a552'); g.addColorStop(.5, '#efc478'); g.addColorStop(1, '#dba75a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 60; k++) { c.strokeStyle = `rgba(130,80,25,${R(.05, .16)})`; c.lineWidth = R(1, 4); const x = R(w); c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + R(-14, 14), 500, x + R(-14, 14), 1000, x, h); c.stroke(); }
  // 85 → 205 cm, 12,5 px par cm
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '66px Anton';
  for (let v = 86; v <= 204; v++) { const y = h - (v - 85) * 12.5, d = v % 10 === 0, m = v % 5 === 0; c.fillStyle = v === 160 ? '#d3201d' : '#2a1808'; c.fillRect(w - (d ? 118 : m ? 84 : 52), y - (d ? 4 : 2.5), 110, d ? 8 : 5); if (d) c.fillText(v, 26, y + 4); }
  c.strokeStyle = '#1c120a'; c.lineWidth = 16; c.strokeRect(0, 0, w, h);
});

/* ───────── 1. Mur à toise ───────── */
export function murToise() {
  const s = new T.Scene(), g = new T.Group(); s.add(g); s.background = new T.Color(0xcfc3b2);
  const bois = parquet(); bois.repeat.set(1.7, 1.7); bois.rotation = .6;
  plan(g, 900, 700, 0, 0, 250, new T.MeshLambertMaterial({ map: bois }), { rx: -Math.PI / 2 });
  const mur = new T.MeshLambertMaterial({ color: 0xece0d2 });
  plan(g, 900, 270, 0, 135, -40, mur);
  plan(g, 900, 700, 0, 262, 300, new T.MeshBasicMaterial({ color: 0x8c7056 }), { rx: Math.PI / 2 });
  const gm = new T.MeshLambertMaterial({ color: 0xf4ece2 });
  // porte
  boite(g, 10, 226, 7, -36, 113, -38, gm); boite(g, 10, 226, 7, 72, 113, -38, gm); boite(g, 118, 10, 7, 18, 230, -38, gm);
  boite(g, 100, 226, 3, 18, 113, -39, M(0xf6efe3), { ombre: false });
  for (const [y, h] of [[62, 86], [170, 96]]) for (const x of [-5, 41]) { boite(g, 36, h, 2, x, y, -37, M(0xf2eadc), { ombre: false }); }
  boule(g, 4, 61, 100, -32, M(0x4a4038));
  boite(g, 340, 11, 4, -211, 5.5, -37, gm); boite(g, 340, 11, 4, 247, 5.5, -37, gm);
  const t = new T.Mesh(new T.BoxGeometry(20, 120, 2.5), new T.MeshLambertMaterial({ map: tex(toise()) })); t.position.set(-56, 145, -34); t.castShadow = true; g.add(t);
  const p = plan(g, 54, 76, 108, 150, -38, new T.MeshLambertMaterial({ map: affiche('espace') })); p.rotation.z = -.03;
  s.add(new T.HemisphereLight(0xfff1e2, 0x9a7a62, 1.25));
  const sp = new T.SpotLight(0xffe6cc, 2.9, 0, .55, 1, 0); sp.position.set(90, 330, 380); sp.target.position.set(-10, 110, -40); sp.castShadow = true; sp.shadow.mapSize.set(2048, 2048); sp.shadow.radius = 7; sp.shadow.bias = -.002; sp.shadow.camera.near = 100; sp.shadow.camera.far = 900; s.add(sp, sp.target);
  s.userData = { spot: sp };
  return s;
}

/* ───────── 2. Parc en automne ───────── */
const feuillage = () => tex(toile(256, 256, (c, w) => {
  for (let i = 0; i < 120; i++) { const a = R(6.3), r = Math.sqrt(R()) * 108, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r; const l = R(.62, 1.05); c.fillStyle = `rgb(${225 * l | 0},${(R(84, 128)) * l | 0},${36 * l | 0})`; c.save(); c.translate(x, y); c.rotate(R(6.3)); c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(0, -10, 13, 0); c.quadraticCurveTo(0, 10, -13, 0); c.fill(); c.restore(); }
}));
function arbre(g, x, z, k, mf) {
  const mt = M(0x4a2c1c), m = new T.Group(); m.position.set(x, 0, z); m.scale.setScalar(k); g.add(m);
  const bras = (a, b, r1, r2) => { const d = new T.Vector3().subVectors(b, a), L = d.length(), c = new T.Mesh(new T.CylinderGeometry(r2, r1, L, 9), mt); c.position.copy(a).addScaledVector(d, .5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; m.add(c); };
  const V = (a, b, c) => new T.Vector3(a, b, c), n = V(R(-8, 8), 190, 0); bras(V(0, -5, 0), n, 21, 14);
  const bouts = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + R(.5), b = V(n.x + Math.cos(a) * R(70, 130), R(290, 380), Math.sin(a) * R(50, 100)); bras(n, b, 11, 5); bouts.push(b); for (let j = 0; j < 2; j++) { const e = b.clone().add(V(R(-80, 80), R(20, 90), R(-60, 60))); bras(b, e, 5, 2); bouts.push(e); } }
  const N = 420, q = new T.InstancedMesh(new T.PlaneGeometry(74, 74), mf, N), o = new T.Object3D(), col = new T.Color();
  for (let i = 0; i < N; i++) { const b = bouts[i % bouts.length]; o.position.set(b.x + R(-75, 75), b.y + R(-45, 80), b.z + R(-65, 65)); o.rotation.set(R(-.7, .7), R(-.8, .8), R(6.3)); o.scale.setScalar(R(.6, 1.15)); o.updateMatrix(); q.setMatrixAt(i, o.matrix); const l = .85 + .75 * Math.min(1, Math.max(0, (o.position.y - 230) / 260)) + R(-.1, .1); q.setColorAt(i, col.setRGB(l, l * R(.86, 1), l * .9)); }
  q.castShadow = true; m.add(q);
}
const facade = (c1, c2) => tex(toile(1024, 768, (c, w, h) => {
  c.fillStyle = c1; c.fillRect(0, 0, w, h);
  for (let y = 0; y < 6; y++) { for (let x = 0; x < 9; x++) { const X = 26 + x * 111, Y = 24 + y * 124, r = R(); c.fillStyle = r > .86 ? '#ffd98a' : r > .5 ? '#6d5a5c' : '#5a4a50'; c.fillRect(X, Y, 66, 74); c.strokeStyle = '#e3c7a5'; c.lineWidth = 5; c.strokeRect(X, Y, 66, 74); c.beginPath(); c.moveTo(X + 33, Y); c.lineTo(X + 33, Y + 74); c.stroke(); } c.fillStyle = c2; c.fillRect(0, y * 124 + 114, w, 5); }
}));
export function parc() {
  const s = new T.Scene(), g = new T.Group(); s.add(g);
  s.background = tex(toile(16, 1024, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#77707f'); q.addColorStop(.35, '#a7948f'); q.addColorStop(.62, '#e8c18e'); q.addColorStop(.8, '#f6d69c'); q.addColorStop(1, '#e8bd84'); c.fillStyle = q; c.fillRect(0, 0, w, h); }));
  s.fog = new T.Fog(0xe0b88c, 700, 3600);
  const herbe = tex(toile(512, 512, (c, w, h) => { c.fillStyle = '#6a6a2e'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { c.strokeStyle = `rgba(${R(70, 160)},${R(80, 140)},${R(24, 54)},.55)`; c.lineWidth = 2; const x = R(w), y = R(h); c.beginPath(); c.moveTo(x, y); c.lineTo(x + R(-5, 5), y - R(6, 18)); c.stroke(); } }), 12, 12);
  plan(g, 5000, 5000, 0, -1, -900, new T.MeshLambertMaterial({ map: herbe }), { rx: -Math.PI / 2 });
  const piste = tex(toile(512, 512, (c, w, h) => { c.fillStyle = '#87392c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = R() > .5 ? 'rgba(60,20,16,.3)' : 'rgba(210,110,80,.25)'; c.fillRect(R(w), R(h), 3, 3); } }), 4, 3);
  plan(g, 620, 330, 0, .3, 20, new T.MeshLambertMaterial({ map: piste }), { rx: -Math.PI / 2 });
  const bt = M(0xb6a694); boite(g, 636, 7, 9, 0, 2, -148, bt); boite(g, 636, 7, 9, 0, 2, 188, bt); boite(g, 9, 7, 336, -314, 2, 20, bt); boite(g, 9, 7, 336, 314, 2, 20, bt);
  plan(g, 5000, 150, 0, .1, -420, M(0x93877f), { rx: -Math.PI / 2 });
  // portique : poteaux noirs, bagues orange, barre à 235 cm
  const noir = M(0x26242c), bague = M(0xff8a1c);
  for (const x of [-135, 135]) { cyl(g, 7, 7, 268, x, 134, 0, noir); cyl(g, 8, 8, 13, x, 235, 0, bague); cyl(g, 8, 8, 13, x, 150, 0, bague); boule(g, 7.4, x, 269, 0, bague); }
  cyl(g, 2.6, 2.6, 270, 0, 235, 0, M(0xc3c1c4), { rz: Math.PI / 2, n: 14 });
  cyl(g, 7, 7, 215, 330, 107, -60, noir); cyl(g, 2.4, 2.4, 200, 235, 190, -32, M(0xb7b5b8), { rz: Math.PI / 2, n: 12 });
  // immeubles, haies
  const f1 = facade('#c79f82', '#a97f66'), f2 = facade('#cf9a80', '#ad7560');
  for (const [w, h, x, z, f] of [[900, 640, -620, -1500, f1], [820, 760, 330, -1750, f1], [700, 560, 1050, -1450, f2], [560, 480, -1300, -1350, f2]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, 200), new T.MeshLambertMaterial({ map: f })); m.position.set(x, h / 2, z); g.add(m); boite(g, w + 20, 16, 210, x, h + 8, z, M(0x9a7a68), { bord: false }); }
  const h1 = M(0x59582c), h2 = M(0x4b4c26); for (let i = 0; i < 40; i++) boule(g, R(80, 125), -1500 + i * 78, R(18, 45), -900 - R(120), i % 2 ? h1 : h2, { s: [1.15, .95, .7] });
  const mf = new T.MeshLambertMaterial({ map: feuillage(), alphaTest: .45, side: T.DoubleSide });
  arbre(g, -265, -330, 1.15, mf); arbre(g, 285, -300, 1.2, mf); arbre(g, -640, -560, 1.35, mf); arbre(g, 660, -620, 1.4, mf); arbre(g, 40, -760, 1.35, mf);
  // lampadaire
  const lam = x => { cyl(g, 4, 5.5, 330, x, 165, -200, noir); cyl(g, 9, 11, 26, x, 13, -200, noir); cyl(g, 21, 13, 34, x, 340, -200, new T.MeshBasicMaterial({ color: 0xffe0a0 })); cyl(g, 7, 25, 12, x, 362, -200, noir); }; lam(-120); lam(430);
  // banc, poubelle, toboggan, balançoire
  const bb = M(0x7a4a2e); for (let i = 0; i < 3; i++) { boite(g, 170, 8, 5, 235, 62 + i * 15, -240, bb); boite(g, 170, 4, 12, 235, 44, -226 + i * 14, bb); } for (const x of [165, 305]) boite(g, 6, 46, 40, x, 22, -214, noir);
  cyl(g, 17, 15, 52, 375, 26, -200, M(0x34503c));
  const rouge = M(0xc93a2c); for (const x of [-455, -395]) for (const z of [-430, -480]) cyl(g, 4, 4, 210, x, 105, z, M(0x466a92)); boite(g, 66, 8, 58, -425, 120, -455, M(0xe08a2c)); const toit = new T.Mesh(new T.ConeGeometry(56, 52, 4), rouge); toit.position.set(-425, 236, -455); toit.rotation.y = .78; g.add(toit); boite(g, 44, 5, 170, -425, 66, -355, M(0xf0a030), { rx: .72 });
  for (const [x, z] of [[560, -380], [740, -380]]) for (const d of [-26, 26]) { const m = cyl(g, 4, 4, 215, x, 105, z + d, rouge); m.rotation.x = d > 0 ? -.24 : .24; } cyl(g, 4, 4, 184, 650, 208, -380, rouge, { rz: Math.PI / 2 });
  // feuilles au sol + brins d'herbe
  const lf = new T.Shape(); lf.moveTo(-5, 0); lf.quadraticCurveTo(0, 3.6, 5, 0); lf.quadraticCurveTo(0, -3.6, -5, 0);
  const NF = 900, fe = new T.InstancedMesh(new T.ShapeGeometry(lf), new T.MeshLambertMaterial({ side: T.DoubleSide }), NF), o = new T.Object3D(), col = new T.Color();
  for (let i = 0; i < NF; i++) { o.position.set(R(-420, 420), 1.6, R(-420, 230)); o.rotation.set(-Math.PI / 2 + R(-.3, .3), R(-.3, .3), R(6.3)); o.scale.setScalar(R(.7, 1.5)); o.updateMatrix(); fe.setMatrixAt(i, o.matrix); fe.setColorAt(i, col.set([0xe0792c, 0xc9501f, 0xe9a23c, 0xb23a1c][i % 4])); } fe.receiveShadow = true; g.add(fe);
  const br = new T.Shape(); br.moveTo(-1, 0); br.lineTo(1, 0); br.lineTo(.5, 17); const NB = 4200, he = new T.InstancedMesh(new T.ShapeGeometry(br), new T.MeshLambertMaterial({ side: T.DoubleSide }), NB);
  for (let i = 0; i < NB; i++) { const av = i % 3 === 0; o.position.set(R(-520, 520), 0, av ? R(194, 330) : R(-360, -154)); o.rotation.set(R(-.25, .25), R(-.5, .5), R(-.35, .35)); o.scale.set(1, R(.5, 1.25), 1); o.updateMatrix(); he.setMatrixAt(i, o.matrix); he.setColorAt(i, col.setRGB(R(.45, .75), R(.45, .62), R(.14, .24))); } g.add(he);
  s.add(new T.HemisphereLight(0xffdcb4, 0x6a4a3a, 1.75));
  const so = new T.DirectionalLight(0xffc27a, 2.3); so.position.set(420, 520, 260); so.target.position.set(0, 60, -120); so.castShadow = true; so.shadow.mapSize.set(2048, 2048); Object.assign(so.shadow.camera, { left: -700, right: 700, top: 700, bottom: -500, near: 50, far: 1800 }); so.shadow.radius = 4; so.shadow.bias = -.002; s.add(so, so.target);
  return s;
}

/* ───────── 3. Chambre ─────────  fond z=-190, côté gauche x=-230 (lit), droite x=250 */
export function chambre() {
  const s = new T.Scene(), g = new T.Group(); s.add(g); s.background = new T.Color(0x2b2a44);
  const bois = parquet(); bois.repeat.set(1.7, 1.7); bois.rotation = .35;
  plan(g, 900, 900, 0, 0, 200, new T.MeshLambertMaterial({ map: bois }), { rx: -Math.PI / 2 });
  const mur = M(0x74789c), mur2 = M(0xb9a8b4);
  const ciel = new T.MeshBasicMaterial({ map: null }), etoiles = [];
  const ct = soir => tex(toile(512, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); if (soir) { q.addColorStop(0, '#8a6a9c'); q.addColorStop(.5, '#e08c86'); q.addColorStop(1, '#ffc78c'); } else { q.addColorStop(0, '#152250'); q.addColorStop(1, '#3c58a0'); } c.fillStyle = q; c.fillRect(0, 0, w, h); if (!soir) for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(255,255,255,${R(.4, 1)})`; c.beginPath(); c.arc(R(w), R(h * .7), R(1, 2.6), 0, 7); c.fill(); } c.fillStyle = soir ? '#7d6a86' : '#26376a'; c.beginPath(); c.moveTo(0, 430); c.quadraticCurveTo(140, 330, 270, 410); c.quadraticCurveTo(400, 340, 512, 400); c.lineTo(512, 512); c.lineTo(0, 512); c.fill(); c.fillStyle = soir ? '#43512f' : '#1b2c30'; for (let i = 0; i < 260; i++) { const a = R(6.3), r = Math.sqrt(R()) * 110; c.beginPath(); c.arc(420 + Math.cos(a) * r, 330 + Math.sin(a) * r * 1.1, 13, 0, 7); c.fill(); } }));
  const cSoir = ct(true), cNuit = ct(false);
  // mur du fond percé d'une fenêtre (x 0..130, y 95..235)
  const f = { x0: -10, x1: 130, y0: 95, y1: 236 };
  const mf = (x0, x1, y0, y1) => plan(g, x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2, -190, mur);
  mf(-330, f.x0, 0, 280); mf(f.x1, 330, 0, 280); mf(f.x0, f.x1, 0, f.y0); mf(f.x0, f.x1, f.y1, 280);
  const vitre = plan(g, 260, 220, 60, 165, -230, ciel, { recoit: false });
  const bl = M(0xeae4ea); boite(g, 150, 8, 9, 60, f.y1, -188, bl); boite(g, 156, 7, 16, 60, f.y0, -184, bl); for (const x of [f.x0, 60, f.x1]) boite(g, 6, 142, 7, x, 165, -188, bl); boite(g, 140, 4, 5, 60, 195, -188, bl);
  const rid = M(0xd9b694); for (const x of [-22, 142]) for (let i = 0; i < 5; i++) cyl(g, 5, 6, 200, x - 16 + i * 8, 150, -178 + (i % 2) * 5, rid, { n: 10 }); cyl(g, 2, 2, 230, 60, 253, -174, M(0x2a2430), { rz: Math.PI / 2 });
  plan(g, 900, 900, 0, 280, 200, M(0x8c7f92), { rx: Math.PI / 2 }); plan(g, 900, 280, -330, 140, 200, mur2, { ry: Math.PI / 2 }); plan(g, 900, 280, 330, 140, 200, mur2, { ry: -Math.PI / 2 }); 
  const pl = M(0xd8d2de); boite(g, 660, 12, 4, 0, 6, -188, pl); boite(g, 4, 12, 600, -328, 6, 100, pl); boite(g, 4, 12, 600, 328, 6, 100, pl);
  // bureau, ordinateur, chaise, lampe de chevet
  const br = M(0x7a4530), nr = M(0x24222e); boite(g, 165, 6, 62, 72, 76, -150, br); for (const x of [-4, 148]) for (const z of [-175, -126]) boite(g, 6, 74, 6, x, 37, z, nr);
  boite(g, 42, 2, 28, 55, 80, -150, M(0x4a3f78)); const ec = boite(g, 42, 27, 2, 55, 94, -164, M(0x4a3f78), { rx: -.18 }); plan(g, 38, 23, 55, 94, -162.4, new T.MeshBasicMaterial({ color: 0x6d58c8 }), { rx: -.18 });
  cyl(g, 4.5, 4, 11, 22, 85, -140, M(0xd0402e)); for (let i = 0; i < 4; i++) boite(g, 32, 4.5, 24, 122 + (i % 2) * 3, 81.5 + i * 5, -150, M([0x7d4fb0, 0xd8a13c, 0x4aa37c, 0xc9553c][i]));
  boite(g, 46, 8, 44, 98, 46, -92, nr); boite(g, 42, 54, 6, 98, 84, -70, nr, { rx: .06 }); cyl(g, 3, 3, 36, 98, 26, -92, nr); for (let i = 0; i < 5; i++) { const a = i * 1.257; const b = boite(g, 24, 4, 4, 98 + Math.cos(a) * 12, 8, -92 + Math.sin(a) * 12, nr); b.rotation.y = -a; boule(g, 3.6, 98 + Math.cos(a) * 24, 4, -92 + Math.sin(a) * 24, nr); }
  boite(g, 38, 48, 34, -52, 24, -166, M(0xe6dfe4)); boite(g, 32, 17, 2, -52, 35, -148, M(0xd2cad2)); boule(g, 1.8, -52, 35, -146, nr); cyl(g, 2, 7, 14, -56, 55, -166, M(0x8a5a3a)); const aj = cyl(g, 9, 15, 20, -56, 70, -166, new T.MeshBasicMaterial({ color: 0xffd894 }), { ombre: false });
  // lit le long du mur gauche/fond
  const lit = new T.Group(); g.add(lit); boite(lit, 200, 22, 96, -190, 22, -128, br); boite(lit, 8, 74, 100, -292, 37, -128, br); boite(lit, 8, 52, 100, -88, 26, -128, br); boite(lit, 192, 20, 90, -190, 42, -128, M(0xe9e3ea)); boite(lit, 104, 14, 96, -146, 50, -127, M(0x2f5a94)); boite(lit, 40, 14, 62, -264, 58, -128, M(0xf6f2f6));
  // bibliothèque + plante (mur gauche)
  const bi = new T.Group(); g.add(bi); bi.position.set(-300, 0, 20); bi.rotation.y = Math.PI / 2; const bf = M(0x6a3526); boite(bi, 110, 5, 32, 0, 3, 0, bf); boite(bi, 110, 5, 32, 0, 48, 0, bf); boite(bi, 110, 5, 32, 0, 94, 0, bf); boite(bi, 5, 96, 32, -54, 48, 0, bf); boite(bi, 5, 96, 32, 54, 48, 0, bf); boite(bi, 108, 94, 2, 0, 48, -15, bf);
  for (const y of [6, 51]) { let x = -48; while (x < 44) { const w = R(5, 9), h = R(28, 39); boite(bi, w, h, 24, x + w / 2, y + h / 2, 1, M([0xc2402f, 0x2f7f74, 0xe0a03a, 0x5a4a9c, 0xe8dcc8, 0x3a6ab0, 0xe0752a][R(7) | 0])); x += w + .6; } }
  cyl(bi, 11, 8, 18, 22, 106, 0, M(0xb85a34)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, q = new T.Mesh(new T.SphereGeometry(1, 10, 8), M(i % 2 ? 0x3d7a45 : 0x2f6438)); q.scale.set(4.6, 24, 2); q.position.set(22 + Math.cos(a) * 11, 134, Math.sin(a) * 11); q.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); q.castShadow = true; bi.add(q); }
  // armoire, cartons, affiches, ballon, sac, tapis, baskets, guirlande
  boite(g, 118, 226, 62, 232, 113, -158, M(0xd2c6d6)); boite(g, 1.6, 214, 1, 232, 113, -126, M(0x8f8496)); for (const x of [224, 240]) boite(g, 2.6, 26, 3, x, 118, -125, nr); boite(g, 76, 26, 44, 222, 239, -156, M(0xa9713f));
  plan(g, 62, 86, 326, 165, 30, new T.MeshLambertMaterial({ map: affiche('mont') }), { ry: -Math.PI / 2 }); plan(g, 62, 86, -326, 178, 120, new T.MeshLambertMaterial({ map: affiche('espace') }), { ry: Math.PI / 2 });
  const bal = tex(toile(512, 256, (c, w, h) => { c.fillStyle = '#e0702a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#241510'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); for (const x of [0, 128, 256, 384, 512]) { c.moveTo(x, 0); c.lineTo(x, h); } c.stroke(); }));
  const ballon = boule(g, 12, 200, 12, -105, new T.MeshLambertMaterial({ map: bal })); ballon.rotation.set(.4, .5, .3);
  boule(g, 17, 158, 19, -166, M(0x2f7a5c), { s: [1, 1.25, .75] });
  const tap = tex(toile(1024, 512, (c, w, h) => { c.fillStyle = '#2f7f74'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${R() > .5 ? '10,50,46' : '140,220,200'},.12)`; c.fillRect(R(w), R(h), 4, 2); } c.strokeStyle = '#e9e2cf'; c.lineWidth = 12; c.strokeRect(34, 34, w - 68, h - 68); }));
  const tm = boite(g, 262, 1.6, 104, 0, .9, 0, new T.MeshLambertMaterial({ map: tap }));
  for (const [x, z, r] of [[-150, -20, .3], [-128, -14, .15]]) { const q = new T.Group(); q.position.set(x, 0, z); q.rotation.y = r; g.add(q); boite(q, 13, 4, 30, 0, 2, 0, M(0xf4eeee)); boule(q, 7, 0, 7, 6, M(0xd8322a), { s: [.95, .75, 1.35] }); boule(q, 7, 0, 10, -7, M(0xc42a24), { s: [.95, .9, 1] }); }
  const amp = new T.MeshBasicMaterial({ color: 0xffe9b8 }); for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const u = i / 13; boule(g, 1.9, -320 + (k * 215) + u * 215, 262 - Math.sin(u * Math.PI) * 24, -184, amp).castShadow = false; }
  const he = new T.HemisphereLight(0xb8b4e8, 0x6a4236, 1.25); s.add(he);
  const sp = new T.SpotLight(0xffd6a0, 5, 0, .62, .95, 0); sp.position.set(-40, 400, 170); sp.target.position.set(0, 0, 0); sp.castShadow = true; sp.shadow.mapSize.set(2048, 2048); sp.shadow.radius = 6; sp.shadow.bias = -.002; sp.shadow.camera.near = 100; sp.shadow.camera.far = 900; s.add(sp, sp.target);
  const pt = new T.PointLight(0xffb45e, 26000, 420, 1.85); pt.position.set(-56, 76, -140); s.add(pt);
  s.userData.ambiance = a => { // 'soir' | 'nuit' | 'dodo'
    ciel.map = a === 'soir' ? cSoir : cNuit; ciel.color.setScalar(a === 'dodo' ? .55 : 1); ciel.needsUpdate = true;
    he.color.set(a === 'soir' ? 0xd8b4d0 : 0xb0aee0); he.intensity = a === 'soir' ? 1.6 : a === 'nuit' ? 1.3 : .75; sp.intensity = a === 'dodo' ? .15 : a === 'soir' ? 4.2 : 4.6; sp.color.set(a === 'soir' ? 0xffc08a : 0xffd6a0); pt.intensity = a === 'dodo' ? 0 : 26000; aj.material.color.set(a === 'dodo' ? 0x51506e : 0xffd894); amp.color.set(a === 'dodo' ? 0x8d86a0 : 0xffe9b8);
  };
  return s;
}

/* ───────── 4. Mur nu (anges au mur) ───────── */
export function murNu() {
  const s = new T.Scene(), g = new T.Group(); s.add(g); s.background = new T.Color(0x8d7a78);
  const bois = parquet(); bois.repeat.set(1.7, 1.7); bois.rotation = .6; plan(g, 900, 700, 0, 0, 260, new T.MeshLambertMaterial({ map: bois }), { rx: -Math.PI / 2 });
  plan(g, 900, 270, 0, 135, -30, M(0xe6cbbb)); plan(g, 900, 700, 0, 262, 300, new T.MeshBasicMaterial({ color: 0x6d5347 }), { rx: Math.PI / 2 }); boite(g, 900, 11, 4, 0, 5.5, -28, M(0xf0e2d8));
  plan(g, 62, 86, -66, 128, -28, new T.MeshLambertMaterial({ map: affiche('mont') }));
  const tap = tex(toile(512, 512, (c, w, h) => { c.fillStyle = '#2f7f74'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e9e2cf'; c.lineWidth = 12; c.strokeRect(24, 24, w - 48, h - 48); })); const t = boite(g, 170, 1.6, 110, -110, .9, 128, new T.MeshLambertMaterial({ map: tap })); t.rotation.y = .12;
  const bal = tex(toile(512, 256, (c, w, h) => { c.fillStyle = '#e0702a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#241510'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); for (const x of [0, 128, 256, 384, 512]) { c.moveTo(x, 0); c.lineTo(x, h); } c.stroke(); })); boule(g, 12, 84, 12, -8, new T.MeshLambertMaterial({ map: bal })).rotation.set(.3, .6, .2);
  s.add(new T.HemisphereLight(0xffe4dc, 0x9a6a58, 1.35)); const sp = new T.SpotLight(0xffe2c4, 4.6, 0, .62, 1, 0); sp.position.set(180, 300, 380); sp.target.position.set(40, 130, -30); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.radius = 6; sp.shadow.bias = -.002; sp.shadow.camera.near = 80; sp.shadow.camera.far = 900; s.add(sp, sp.target); return s;
}
