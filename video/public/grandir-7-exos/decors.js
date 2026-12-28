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

// plafond chaud au centre, sombre aux bords ; tache de lumière de fenêtre ; halo ; tissu drapé
const plafond = (a, b) => tex(toile(256, 256, (c, w, h) => { const q = c.createLinearGradient(0, 256, 0, 0); q.addColorStop(0, a); q.addColorStop(.42, b); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(0, 0, w, h); }));
const lum = (f) => { const t = tex(toile(512, 512, f)); return t; };
const fenetre = (g, w, h, x, y, z, a) => plan(g, w, h, x, y, z, new T.MeshBasicMaterial({ map: lum(c => { c.filter = 'blur(26px)'; c.fillStyle = 'rgba(255,252,240,.85)'; c.beginPath(); c.moveTo(70, 40); c.lineTo(440, 74); c.lineTo(440, 480); c.lineTo(70, 446); c.fill(); }), transparent: true, opacity: a, depthWrite: false }), { recoit: false });
const halo = (g, d, x, y, z, a) => plan(g, d, d, x, y, z, new T.MeshBasicMaterial({ map: lum(c => { const q = c.createRadialGradient(256, 256, 8, 256, 256, 250); q.addColorStop(0, 'rgba(255,246,224,1)'); q.addColorStop(.35, 'rgba(255,240,214,.5)'); q.addColorStop(1, 'rgba(255,236,205,0)'); c.fillStyle = q; c.fillRect(0, 0, 512, 512); }), transparent: true, opacity: a, depthWrite: false }), { recoit: false });
const drap = (g, x0, x1, y, z0, z1, tombe, pli, mat) => { const nx = 60, nz = 60, L = (z1 - z0) + tombe + 14, geo = new T.PlaneGeometry(1, 1, nx, nz), p = geo.attributes.position; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, s = j / nz * L, r = 8, plat = z1 - z0 - r; let Y, Z; if (s < plat) { Y = 0; Z = s; } else if (s < plat + r * 1.571) { const a = (s - plat) / r; Y = -r + Math.cos(a) * r; Z = plat + Math.sin(a) * r; } else { Y = -r - (s - plat - r * 1.571); Z = plat + r; } const x = x0 + u * (x1 - x0), f = (Math.sin(x * .16 + s * .045) * .6 + Math.sin(x * .33 - s * .03 + 1.7) * .35 + Math.sin(x * .07 + s * .09) * .5) * pli * .5; p.setXYZ(j * (nx + 1) + i, x, y + Y + (s < plat ? f : f * .3), z0 + Z + (s < plat ? 0 : f)); } geo.computeVertexNormals(); const m = new T.Mesh(geo, mat); m.material.side = T.DoubleSide; m.castShadow = m.receiveShadow = true; g.add(m); return m; };

const parquet = (k = 1) => tex(toile(2048, 2048, (c, w, h) => {
  const n = 7, ph = h / n;
  for (let i = 0; i < n; i++) {
    let x = -R(500);
    while (x < w) {
      const L = R(620, 1100), t = R(-14, 14);
      c.fillStyle = `rgb(${(168 + t) * k | 0},${(112 + t * .8) * k * (k > 1 ? 1.16 : 1) | 0},${(74 + t * .6) * k * (k > 1 ? 1.4 : 1) | 0})`; c.fillRect(x, i * ph, L, ph);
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
    c.fillStyle = '#f5b83e'; c.beginPath(); c.arc(388, 138, 62, 0, 7); c.fill();
    c.save(); c.translate(250, 365); c.rotate(-.35); c.strokeStyle = '#efedf4'; c.lineCap = c.lineJoin = 'round'; const mb = (w, ...q) => { c.lineWidth = w; c.beginPath(); q.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
    mb(58, [-38, 0], [42, -4]); mb(32, [-40, 8], [-104, 40], [-168, 18]); mb(32, [-46, -8], [-112, -20], [-160, -66]); mb(26, [40, 10], [92, 62], [142, 40]); mb(26, [36, -18], [70, -80], [128, -94]); c.fillStyle = '#efedf4'; c.beginPath(); c.arc(100, -18, 46, 0, 7); c.fill(); c.fillStyle = '#35406e'; c.beginPath(); c.ellipse(114, -16, 25, 29, 0, 0, 7); c.fill(); c.fillStyle = '#c9c7d6'; c.fillRect(-40, -56, 62, 30); c.restore();
    c.fillStyle = '#efe6d6'; c.font = '66px Anton'; c.textAlign = 'center'; c.fillText('SANS GRAVITÉ', w / 2, 640);
  } else {
    c.fillStyle = '#c9b79c'; c.fillRect(0, 0, w, h); c.fillStyle = '#d2402c'; c.beginPath(); c.arc(256, 262, 118, 0, 7); c.fill();
    c.fillStyle = '#17223a'; c.beginPath(); c.moveTo(0, 720); c.lineTo(0, 560); c.lineTo(170, 270); c.lineTo(214, 322); c.lineTo(256, 268); c.lineTo(300, 322); c.lineTo(342, 270); c.lineTo(512, 560); c.lineTo(512, 720); c.fill();
  }
}));
export const toise = (rouge = 160) => toile(300, 1500, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#dcb468'); g.addColorStop(.5, '#ecca84'); g.addColorStop(1, '#dcb46c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 60; k++) { c.strokeStyle = `rgba(130,80,25,${R(.03, .08)})`; c.lineWidth = R(1, 4); const x = R(w); c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + R(-14, 14), 500, x + R(-14, 14), 1000, x, h); c.stroke(); }
  // 85 → 205 cm, 12,5 px par cm
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '66px Anton';
  for (let v = 86; v <= 204; v++) { const y = h - (v - 85) * 12.5, d = v % 10 === 0, m = v % 5 === 0; c.fillStyle = v === rouge ? '#d3201d' : '#2a1808'; c.fillRect(w - (d ? 118 : m ? 84 : 52), y - (d ? 4 : 2.5), 110, d ? 8 : 5); if (d) c.fillText(v, 26, y + 4); }
  c.strokeStyle = '#1c120a'; c.lineWidth = 16; c.strokeRect(0, 0, w, h);
});

/* ───────── 1. Mur à toise ───────── */
export function murToise() {
  const s = new T.Scene(), g = new T.Group(); s.add(g); s.background = new T.Color(0xcfc3b2);
  const bois = parquet(1.18); bois.repeat.set(2.2, 3.6); bois.rotation = 1.42;
  plan(g, 900, 900, 0, 0, 350, new T.MeshLambertMaterial({ map: bois, color: 0xfff0dc }), { rx: -Math.PI / 2 });
  const mur = new T.MeshLambertMaterial({ color: 0xe6e3dc });
  plan(g, 900, 270, 0, 135, -40, mur);
  plan(g, 900, 700, 0, 252, 310, new T.MeshBasicMaterial({ map: plafond('#a58d74', '#6a5846') }), { rx: Math.PI / 2 });
  const gm = new T.MeshLambertMaterial({ color: 0xf1efea });
  // porte
  boite(g, 10, 226, 7, -36, 113, -38, gm); boite(g, 10, 226, 7, 72, 113, -38, gm); boite(g, 118, 10, 7, 18, 230, -38, gm);
  boite(g, 100, 226, 3, 18, 113, -39, M(0xf6f4f0), { ombre: false });
  for (const [y, h] of [[62, 86], [170, 96]]) for (const x of [-5, 41]) { boite(g, 36, h, 2, x, y, -37, M(0xf3f1ec), { ombre: false }); }
  fenetre(g, 118, 190, 24, 128, -34.5, .55);
  boule(g, 4, 61, 100, -32, M(0x4a4038));
  boite(g, 340, 11, 4, -211, 5.5, -37, gm); boite(g, 340, 11, 4, 247, 5.5, -37, gm);
  const t = new T.Mesh(new T.BoxGeometry(20, 120, 2.5), new T.MeshLambertMaterial({ map: tex(toise()) })); s.userData.regle = t; t.position.set(-56, 145, -34); t.castShadow = true; g.add(t);
  const p = plan(g, 45, 63, 91, 146, -31.5, new T.MeshLambertMaterial({ map: affiche('espace') })); p.rotation.z = -.03;
  s.add(new T.HemisphereLight(0xf6f0ea, 0x8f7a68, 1.3));
  const sp = new T.SpotLight(0xfff0de, 2.7, 0, .55, 1, 0); sp.position.set(90, 330, 380); sp.target.position.set(-10, 110, -40); sp.castShadow = true; sp.shadow.mapSize.set(2048, 2048); sp.shadow.radius = 7; sp.shadow.bias = -.002; sp.shadow.camera.near = 100; sp.shadow.camera.far = 900; s.add(sp, sp.target);
  const regle = t, cartes = [regle.material.map, tex(toise(180))]; s.userData = { spot: sp, ambiance: a => { regle.material.map = cartes[a === '180' ? 1 : 0]; } };
  return s;
}

/* ───────── 2. Parc en automne ───────── */
const feuillage = () => tex(toile(256, 256, (c, w) => {
  for (let i = 0; i < 230; i++) { const a = R(6.3), r = Math.sqrt(R()) * 112, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r; const l = R(.62, 1.05); c.fillStyle = `rgb(${212 * l | 0},${(R(78, 116)) * l | 0},${40 * l | 0})`; c.save(); c.translate(x, y); c.rotate(R(6.3)); c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(0, -7, 9, 0); c.quadraticCurveTo(0, 7, -9, 0); c.fill(); c.restore(); }
}));
function arbre(g, x, z, k, mf) {
  const mt = M(0x4a2c1c), m = new T.Group(); m.position.set(x, 0, z); m.scale.setScalar(k); g.add(m);
  const bras = (a, b, r1, r2) => { const d = new T.Vector3().subVectors(b, a), L = d.length(), c = new T.Mesh(new T.CylinderGeometry(r2, r1, L, 9), mt); c.position.copy(a).addScaledVector(d, .5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; m.add(c); };
  const V = (a, b, c) => new T.Vector3(a, b, c), n = V(R(-8, 8), 190, 0); bras(V(0, -5, 0), n, 21, 14);
  const bouts = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + R(.5), b = V(n.x + Math.cos(a) * R(70, 130), R(290, 380), Math.sin(a) * R(50, 100)); bras(n, b, 12, 6); bouts.push(b); for (let j = 0; j < 2; j++) { const e = b.clone().add(V(R(-80, 80), R(20, 90), R(-60, 60))); bras(b, e, 6, 2.4); bouts.push(e); } }
  const N = 260, q = new T.InstancedMesh(new T.PlaneGeometry(70, 70), mf, N), o = new T.Object3D(), col = new T.Color();
  for (let i = 0; i < N; i++) { const b = bouts[i % bouts.length]; o.position.set(b.x + R(-75, 75), b.y + R(-45, 80), b.z + R(-65, 65)); o.rotation.set(R(-.7, .7), R(-.8, .8), R(6.3)); o.scale.setScalar(R(.6, 1.15)); o.updateMatrix(); q.setMatrixAt(i, o.matrix); const l = .85 + .75 * Math.min(1, Math.max(0, (o.position.y - 230) / 260)) + R(-.1, .1); q.setColorAt(i, col.setRGB(l, l * R(.86, 1), l * .9)); }
  q.castShadow = true; m.add(q);
}
const facade = (c1, c2) => tex(toile(1024, 768, (c, w, h) => {
  c.fillStyle = c1; c.fillRect(0, 0, w, h);
  for (let y = 0; y < 6; y++) { for (let x = 0; x < 9; x++) { const X = 26 + x * 111, Y = 24 + y * 124, r = R(); c.fillStyle = r > .86 ? '#ffd98a' : r > .5 ? '#6d5a5c' : '#5a4a50'; c.fillRect(X, Y, 66, 74); c.strokeStyle = '#e3c7a5'; c.lineWidth = 5; c.strokeRect(X, Y, 66, 74); c.beginPath(); c.moveTo(X + 33, Y); c.lineTo(X + 33, Y + 74); c.stroke(); } c.fillStyle = c2; c.fillRect(0, y * 124 + 114, w, 5); }
}));
export function parc() {
  const s = new T.Scene(), g = new T.Group(); s.add(g);
  s.background = tex(toile(16, 1024, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#77717c'); q.addColorStop(.24, '#958b90'); q.addColorStop(.42, '#c2b2a6'); q.addColorStop(.58, '#e8d6b8'); q.addColorStop(1, '#e6cda6'); c.fillStyle = q; c.fillRect(0, 0, w, h); }));
  s.fog = new T.Fog(0xd9c0a2, 450, 3000);
  const herbe = tex(toile(512, 512, (c, w, h) => { c.fillStyle = '#5c5c2c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { c.strokeStyle = `rgba(${R(70, 160)},${R(80, 140)},${R(24, 54)},.55)`; c.lineWidth = 2; const x = R(w), y = R(h); c.beginPath(); c.moveTo(x, y); c.lineTo(x + R(-5, 5), y - R(6, 18)); c.stroke(); } }), 12, 12);
  plan(g, 5000, 5000, 0, -1, -900, new T.MeshLambertMaterial({ map: herbe }), { rx: -Math.PI / 2 });
  const piste = tex(toile(512, 512, (c, w, h) => { c.fillStyle = '#74301f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = R() > .5 ? 'rgba(60,20,16,.3)' : 'rgba(210,110,80,.25)'; c.fillRect(R(w), R(h), 3, 3); } }), 4, 3);
  plan(g, 620, 330, 0, .3, 20, new T.MeshLambertMaterial({ map: piste }), { rx: -Math.PI / 2 });
  const bt = M(0xb6a694); boite(g, 636, 7, 9, 0, 2, -148, bt); boite(g, 636, 7, 9, 0, 2, 188, bt); boite(g, 9, 7, 336, -314, 2, 20, bt); boite(g, 9, 7, 336, 314, 2, 20, bt);
  plan(g, 5000, 150, 0, .1, -420, M(0x93877f), { rx: -Math.PI / 2 });
  // portique : poteaux noirs, bagues orange, barre à 235 cm
  const noir = M(0x26242c), bague = M(0xff8a1c);
  for (const x of [-105, 105]) { cyl(g, 6, 6, 268, x, 134, 0, noir); cyl(g, 8, 8, 13, x, 235, 0, bague); cyl(g, 8, 8, 13, x, 150, 0, bague); boule(g, 7.4, x, 269, 0, bague); }
  cyl(g, 2.4, 2.4, 210, 0, 235, 0, M(0xc3c1c4), { rz: Math.PI / 2, n: 14 });
  cyl(g, 7, 7, 190, 235, 95, -40, noir); cyl(g, 2.4, 2.4, 136, 170, 150, -20, M(0xb7b5b8), { rz: Math.PI / 2, n: 12 });
  // immeubles, haies
  const f1 = facade('#b79a86', '#97796a'), f2 = facade('#bd9684', '#9c7465');
  for (const [w, h, x, z, f] of [[900, 640, -620, -1500, f1], [820, 760, 330, -1750, f1], [700, 560, 1050, -1450, f2], [560, 480, -1300, -1350, f2]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, 200), new T.MeshLambertMaterial({ map: f })); m.position.set(x, h / 2, z); g.add(m); boite(g, w + 20, 16, 210, x, h + 8, z, M(0x9a7a68), { bord: false }); }
  const h1 = M(0x59582c), h2 = M(0x4b4c26); for (let i = 0; i < 40; i++) boule(g, R(80, 125), -1500 + i * 78, R(18, 45), -900 - R(120), i % 2 ? h1 : h2, { s: [1.15, .95, .7] });
  const mf = new T.MeshLambertMaterial({ map: feuillage(), alphaTest: .45, side: T.DoubleSide });
  arbre(g, -330, -340, .98, mf); arbre(g, 330, -330, 1.0, mf); arbre(g, -700, -560, 1.2, mf); arbre(g, 720, -620, 1.2, mf); arbre(g, -120, -820, 1.05, mf); arbre(g, 260, -900, 1.0, mf); arbre(g, 560, 120, .95, mf); arbre(g, -640, 60, .95, mf);
  // lampadaire
  const lam = x => { cyl(g, 4, 5.5, 330, x, 165, -200, noir); cyl(g, 9, 11, 26, x, 13, -200, noir); cyl(g, 21, 13, 34, x, 340, -200, new T.MeshBasicMaterial({ color: 0xffe0a0 })); cyl(g, 7, 25, 12, x, 362, -200, noir); }; lam(-150); lam(480);
  // banc, poubelle, toboggan, balançoire
  const bb = M(0x7a4a2e); for (let i = 0; i < 3; i++) { boite(g, 170, 8, 5, 235, 62 + i * 15, -240, bb); boite(g, 170, 4, 12, 235, 44, -226 + i * 14, bb); } for (const x of [165, 305]) boite(g, 6, 46, 40, x, 22, -214, noir);
  cyl(g, 17, 15, 52, 375, 26, -200, M(0x34503c));
  const rouge = M(0xc93a2c); for (const x of [-455, -395]) for (const z of [-430, -480]) cyl(g, 4, 4, 210, x, 105, z, M(0x466a92)); boite(g, 66, 8, 58, -425, 120, -455, M(0xe08a2c)); const toit = new T.Mesh(new T.ConeGeometry(56, 52, 4), rouge); toit.position.set(-425, 236, -455); toit.rotation.y = .78; g.add(toit); boite(g, 44, 5, 170, -425, 66, -355, M(0xf0a030), { rx: .72 });
  for (const [x, z] of [[560, -380], [740, -380]]) for (const d of [-26, 26]) { const m = cyl(g, 4, 4, 215, x, 105, z + d, rouge); m.rotation.x = d > 0 ? -.24 : .24; } cyl(g, 4, 4, 184, 650, 208, -380, rouge, { rz: Math.PI / 2 });
  const brun = M(0x3a2018); boite(g, 150, 150, 6, -215, 160, -95, brun); boite(g, 176, 8, 40, -215, 240, -95, brun); for (const x of [-285, -145]) cyl(g, 5, 5, 240, x, 120, -95, noir);
  for (const x of [150, 330]) for (const d of [-24, 24]) { const m = cyl(g, 3.6, 3.6, 215, x, 104, -470 + d, rouge); m.rotation.x = d > 0 ? -.22 : .22; } cyl(g, 3.6, 3.6, 190, 240, 208, -470, rouge, { rz: Math.PI / 2 }); for (const x of [205, 275]) { for (const d of [-12, 12]) cyl(g, .8, .8, 150, x + d, 133, -470, noir, { n: 6 }); boite(g, 30, 4, 14, x, 58, -470, noir); }
  // feuilles au sol + brins d'herbe
  const lf = new T.Shape(); lf.moveTo(-5, 0); lf.quadraticCurveTo(0, 3.6, 5, 0); lf.quadraticCurveTo(0, -3.6, -5, 0);
  const NF = 2400, fe = new T.InstancedMesh(new T.ShapeGeometry(lf), new T.MeshLambertMaterial({ side: T.DoubleSide }), NF), o = new T.Object3D(), col = new T.Color();
  for (let i = 0; i < NF; i++) { o.position.set(R(-420, 420), 1.6, R(-420, 230)); o.rotation.set(-Math.PI / 2 + R(-.3, .3), R(-.3, .3), R(6.3)); o.scale.setScalar(R(.45, 1.05)); o.updateMatrix(); fe.setMatrixAt(i, o.matrix); fe.setColorAt(i, col.set([0xe0792c, 0xc9501f, 0xe9a23c, 0xb23a1c][i % 4])); } fe.receiveShadow = true; g.add(fe);
  const br = new T.Shape(); br.moveTo(-1, 0); br.lineTo(1, 0); br.lineTo(.5, 17); const NB = 4200, he = new T.InstancedMesh(new T.ShapeGeometry(br), new T.MeshLambertMaterial({ side: T.DoubleSide }), NB);
  for (let i = 0; i < NB; i++) { const av = i % 3 === 0; o.position.set(R(-520, 520), 0, av ? R(194, 330) : R(-360, -154)); o.rotation.set(R(-.25, .25), R(-.5, .5), R(-.35, .35)); o.scale.set(1, R(.5, 1.25), 1); o.updateMatrix(); he.setMatrixAt(i, o.matrix); he.setColorAt(i, col.setRGB(R(.36, .66), R(.38, .55), R(.13, .22))); } g.add(he);
  s.add(new T.HemisphereLight(0xe6d2cc, 0x5e4840, 1.45));
  const so = new T.DirectionalLight(0xffc48a, 2.0); so.position.set(420, 520, 260); so.target.position.set(0, 60, -120); so.castShadow = true; so.shadow.mapSize.set(2048, 2048); Object.assign(so.shadow.camera, { left: -700, right: 700, top: 700, bottom: -500, near: 50, far: 1800 }); so.shadow.radius = 4; so.shadow.bias = -.002; s.add(so, so.target);
  return s;
}

/* ───────── 3. Chambre ─────────  mur du fond z=-190 (bleu), mur gauche x=-300 et droit x=300 (mauves) */
export function chambre() {
  const s = new T.Scene(), g = new T.Group(); s.add(g); s.background = new T.Color(0x2b2a44);
  const bois = parquet(); bois.repeat.set(2.4, 4.2); bois.rotation = .35;
  plan(g, 1100, 1100, 0, 0, 300, new T.MeshLambertMaterial({ map: bois, color: 0xe9dcd4 }), { rx: -Math.PI / 2 });
  const mur = M(0x66769a), mur2 = M(0xb3a2b4), etoiles = 120, ciel = new T.MeshBasicMaterial({ map: null });
  const ct = soir => tex(toile(768, 768, (c, w, h) => {
    const q = c.createLinearGradient(0, 0, 0, h); if (soir) { q.addColorStop(0, '#8a6a9c'); q.addColorStop(.5, '#d98a92'); q.addColorStop(1, '#f7c090'); } else { q.addColorStop(0, '#132050'); q.addColorStop(1, '#35519a'); } c.fillStyle = q; c.fillRect(0, 0, w, h);
    if (!soir) for (let i = 0; i < etoiles; i++) { c.fillStyle = `rgba(255,255,255,${R(.4, 1)})`; c.beginPath(); c.arc(R(w), R(h * .7), R(.9, 2.2), 0, 7); c.fill(); }
    for (const [col, y, d] of [[soir ? '#9a7f98' : '#2b4076', 600, 120], [soir ? '#7d6a86' : '#1f3060', 660, 80]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(w * .25, y - d, w * .5, y - 10); c.quadraticCurveTo(w * .78, y - d * 1.2, w, y - 20); c.lineTo(w, h); c.lineTo(0, h); c.fill(); }
    c.strokeStyle = soir ? '#3a2c28' : '#0e161c'; c.lineCap = 'round'; for (const [a, b, u, v, e] of [[600, 768, 596, 470, 13], [596, 560, 520, 430, 7], [597, 520, 680, 400, 7], [560, 495, 500, 480, 4], [650, 445, 700, 470, 4]]) { c.lineWidth = e; c.beginPath(); c.moveTo(a, b); c.lineTo(u, v); c.stroke(); }
    for (let i = 0; i < 1500; i++) { const a = R(6.3), r = Math.sqrt(R()) * 168, x = 600 + Math.cos(a) * r * .92, y = 455 + Math.sin(a) * r, l = R(.6, 1.25); c.fillStyle = soir ? `rgb(${66 * l | 0},${78 * l | 0},${40 * l | 0})` : `rgb(${20 * l | 0},${40 * l | 0},${42 * l | 0})`; c.save(); c.translate(x, y); c.rotate(a * 3 + i); c.beginPath(); c.ellipse(0, 0, 11, 4.6, 0, 0, 7); c.fill(); c.restore(); }
  }));
  const cSoir = ct(true), cNuit = ct(false), f = { x0: -10, x1: 118, y0: 98, y1: 232 };
  const mf = (x0, x1, y0, y1) => plan(g, x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2, -190, mur);
  mf(-300, f.x0, 0, 272); mf(f.x1, 300, 0, 272); mf(f.x0, f.x1, 0, f.y0); mf(f.x0, f.x1, f.y1, 272);
  plan(g, 260, 230, 60, 165, -230, ciel, { recoit: false });
  const bl = M(0xe9e6ec); boite(g, 138, 8, 9, 54, f.y1, -188, bl); boite(g, 146, 6, 16, 54, f.y0, -184, bl); for (const x of [f.x0, 54, f.x1]) boite(g, 5, 134, 7, x, 165, -188, bl); boite(g, 128, 4, 5, 54, 192, -188, bl);
  const rid = M(0xddccb4); for (const x of [-24, 130]) for (let i = 0; i < 6; i++) cyl(g, 4, 5, 196, x - 15 + i * 6.4, 146, -177 + (i % 2) * 5, rid, { n: 10 }); cyl(g, 1.8, 1.8, 212, 54, 246, -174, M(0x231e2a), { rz: Math.PI / 2 });
  const pf0 = new T.MeshBasicMaterial({ map: plafond('#c9ab90', '#6f5f60') }); plan(g, 620, 620, 0, 272, 100, pf0, { rx: Math.PI / 2 }); plan(g, 1100, 272, -300, 136, 300, mur2, { ry: Math.PI / 2 }); plan(g, 1100, 272, 300, 136, 300, mur2, { ry: -Math.PI / 2 });
  const pl = M(0xd2ccd8); boite(g, 600, 12, 4, 0, 6, -188, pl); boite(g, 4, 12, 700, -298, 6, 150, pl); boite(g, 4, 12, 700, 298, 6, 150, pl);
  // bureau, ordinateur, tasse, livres, chaise
  const br = M(0x7a4530), nr = M(0x25232f); boite(g, 158, 5, 56, 66, 74, -156, br); for (const x of [-8, 140]) for (const z of [-178, -132]) boite(g, 5, 73, 5, x, 36, z, nr); boite(g, 34, 50, 40, 118, 46, -160, M(0xd9d3dc));
  const vio = M(0x4a3f78), play = tex(toile(256, 160, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#5a49a8'); q.addColorStop(1, '#3b2f7c'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#e9e4ff'; c.beginPath(); c.moveTo(112, 54); c.lineTo(112, 96); c.lineTo(148, 75); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(36, 128, 184, 6); c.fillStyle = '#ff7a5c'; c.fillRect(36, 128, 70, 6); }));
  boite(g, 38, 1.8, 25, 44, 77.5, -154, vio); boite(g, 38, 25, 1.8, 44, 91, -167, vio, { rx: -.16 }); plan(g, 35, 22, 44, 91.3, -165.8, new T.MeshBasicMaterial({ map: play }), { rx: -.16 });
  cyl(g, 4, 3.6, 10, 16, 82, -142, M(0xd0402e)); for (let i = 0; i < 4; i++) boite(g, 30, 4, 22, 106 + (i % 2) * 3, 78.6 + i * 4.2, -156, M([0x7d4fb0, 0xd8a13c, 0x4aa37c, 0x5a4a9c][i]));
  const ch = new T.Group(); ch.position.set(100, 0, -112); ch.rotation.y = -.55; g.add(ch); boite(ch, 40, 6, 40, 0, 45, 0, nr); boite(ch, 35, 40, 5, 0, 82, 19, nr, { rx: .06 }); boite(ch, 5, 22, 4, 0, 56, 21, nr); cyl(ch, 2.4, 2.4, 34, 0, 26, 0, nr); for (let i = 0; i < 5; i++) { const a = i * 1.257, b = boite(ch, 22, 3.4, 3.4, Math.cos(a) * 11, 8, Math.sin(a) * 11, nr); b.rotation.y = -a; boule(ch, 3.2, Math.cos(a) * 22, 3.6, Math.sin(a) * 22, nr); }
  // chevet, lampe, réveil
  boite(g, 34, 44, 32, -46, 22, -168, M(0xdfd9e0)); boite(g, 28, 15, 2, -46, 33, -151, M(0xcbc4ce)); boule(g, 1.6, -46, 33, -149, nr); cyl(g, 1.6, 5, 12, -52, 50, -170, M(0xb9a68c)); const aj = cyl(g, 7, 11, 17, -52, 64, -170, new T.MeshBasicMaterial({ color: 0xffe6b8 }), { ombre: false });
  boite(g, 15, 8, 6, -36, 48, -158, M(0x3a1a18)); const heureT = h => tex(toile(160, 80, (c, w) => { c.fillStyle = '#2a0f10'; c.fillRect(0, 0, w, 80); c.fillStyle = '#ff6a4a'; c.font = '700 52px Inter'; c.textAlign = 'center'; c.fillText(h, 80, 58); })), h1 = heureT('20:15'), h2 = heureT('22:41'), rv = plan(g, 13, 6.4, -36, 48, -154.8, new T.MeshBasicMaterial({ map: h2 }));
  // lit : tête contre le mur gauche, le long du fond
  boite(g, 6, 82, 98, -292, 41, -136, br); boite(g, 6, 50, 98, -92, 25, -136, br); boite(g, 196, 17, 5, -192, 24, -88, br); boite(g, 192, 20, 90, -190, 38, -136, M(0xe4dfe6), { bord: false });
  const lt = M(0x2a5580); drap(g, -206, -95, 57, -183, -83, 20, 3.4, lt); { const fo = M(0xe6ddd0), dr = (x, l, h, p, m) => { const q = new T.Mesh(new T.CylinderGeometry(1, 1, l, 28), m); q.rotation.z = Math.PI / 2; q.scale.set(h, 1, p); q.position.set(x, 50, -106); q.castShadow = q.receiveShadow = true; g.add(q); }; drap(g, -226, -204, 58.5, -183, -81.5, 17, 1.6, fo); }
  const co = new T.Mesh(new T.SphereGeometry(1, 28, 18), M(0xf1ecef)); co.scale.set(19, 7.5, 30); co.position.set(-268, 53, -136); co.castShadow = co.receiveShadow = true; g.add(co);
  // bibliothèque contre le mur gauche, plante dessus
  const bi = new T.Group(); g.add(bi); bi.position.set(-282, 0, -32); bi.rotation.y = Math.PI / 2; const bf = M(0x5e2f22); for (const y of [3, 36, 69, 102]) boite(bi, 92, 4, 30, 0, y, 0, bf); for (const x of [-45, 45]) boite(bi, 4, 104, 30, x, 52, 0, bf); boite(bi, 90, 102, 2, 0, 52, -14, bf);
  for (const y of [5, 38, 71]) { let x = -42; while (x < 36) { const w = R(4, 7.5), h = R(20, 28); boite(bi, w, h, 21, x + w / 2, y + h / 2, 1, M([0xb23a2c, 0x2f6f68, 0xd89a3a, 0x5a4a9c, 0xe3d8c6, 0x355f9c, 0x3f8f4c, 0xe8e2ea][R(8) | 0])); x += w + .5; } }
  cyl(bi, 9, 6.5, 16, 12, 112, 0, M(0xb0563a)); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28, q = new T.Mesh(new T.SphereGeometry(1, 10, 8), M(i % 2 ? 0x3a7446 : 0x2c5c34)); q.scale.set(3.6, 21, 1.6); q.position.set(12 + Math.cos(a) * 9, 136, Math.sin(a) * 9); q.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); q.castShadow = true; bi.add(q); }
  plan(g, 60, 84, -298, 172, 78, new T.MeshLambertMaterial({ map: affiche('espace') }), { ry: Math.PI / 2 });
  // armoire, carton, affiche montagne, ballon, sac
  boite(g, 100, 214, 58, 214, 107, -160, M(0xbdb4c4)); boite(g, 1.4, 204, 1, 214, 107, -130.4, M(0x857c90)); for (const x of [207, 221]) boite(g, 2.4, 30, 3, x, 116, -129, nr); boite(g, 58, 26, 42, 206, 227, -158, M(0x8a6248));
  plan(g, 62, 84, 298, 178, 10, new T.MeshLambertMaterial({ map: affiche('mont') }), { ry: -Math.PI / 2 });
  const bal = tex(toile(512, 256, (c, w, h) => { c.fillStyle = '#c0582c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#241510'; c.lineWidth = 8; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); for (const x of [0, 128, 256, 384, 512]) { c.moveTo(x, 0); c.lineTo(x, h); } c.stroke(); }));
  boule(g, 13, 272, 13, -96, new T.MeshLambertMaterial({ map: bal })).rotation.set(.4, .5, .3);
  const sac = M(0x24594c), sac2 = M(0x2f6e5e); boule(g, 1, 152, 24, -152, sac, { s: [17, 25, 11] }); boule(g, 1, 152, 15, -143, sac2, { s: [13, 12, 7] }); const an = new T.Mesh(new T.TorusGeometry(5, 1.3, 8, 18), sac); an.position.set(152, 50, -152); g.add(an);
  const tap = tex(toile(1024, 512, (c, w, h) => { c.fillStyle = '#2f6f68'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${R() > .5 ? '10,50,46' : '140,220,200'},.1)`; c.fillRect(R(w), R(h), 4, 2); } c.strokeStyle = '#ded8c8'; c.lineWidth = 9; c.strokeRect(30, 30, w - 60, h - 60); }));
  boite(g, 262, 1.6, 104, 0, .9, 0, new T.MeshLambertMaterial({ map: tap }));
  // baskets rouges, profil extrudé
  const pf = new T.Shape(); pf.moveTo(-14, 3); pf.lineTo(-14, 13); pf.quadraticCurveTo(-13, 16, -9, 14); pf.lineTo(-3, 14); pf.quadraticCurveTo(3, 11, 8, 9); pf.quadraticCurveTo(15, 7.5, 15, 3); pf.closePath(); const pfg = new T.ExtrudeGeometry(pf, { depth: 8, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.4, bevelSegments: 3 }); pfg.translate(0, 0, -4);
  for (const [x, z, r] of [[-212, -46, .06], [-206, -28, -.1]]) { const q = new T.Group(); q.position.set(x, 0, z); q.rotation.y = r; g.add(q); const m = new T.Mesh(pfg, M(0xc22c28)); m.castShadow = true; q.add(m); boite(q, 32, 3.6, 12.5, .5, 1.8, 0, M(0xf2eeee), { bord: false }); boule(q, 1, -8.6, 15.4, 0, M(0x2a1416), { s: [4.6, 1.2, 3.8] }); for (const [a, b] of [[-1, 13.6], [2.4, 12.2], [5.6, 10.8]]) boite(q, 1.1, 1, 9, a, b + .9, 0, M(0xffffff), { bord: false, rz: -.35 }); }
  // guirlande sur son fil
  const amp = new T.MeshBasicMaterial({ color: 0xffedc6 }), fl = new T.LineBasicMaterial({ color: 0x1d1a26 }), pts = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const u = i / 8, p = new T.Vector3(-298 + k * 72 + u * 72, 254 - Math.sin(u * Math.PI) * 15, -186); pts.push(p); if (i % 2) { const b = boule(g, 1.5, p.x, p.y - 2, p.z + 1, amp); b.castShadow = false; } } for (const d of [0, .5, 1]) g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts.map(p => p.clone().add(new T.Vector3(0, d, 0)))), fl));
  const he = new T.HemisphereLight(0xb8b4e8, 0x5e4440, 1.25); s.add(he);
  const sp = new T.SpotLight(0xffd6a0, 5, 0, .5, 1, 0); sp.position.set(-40, 420, 170); sp.target.position.set(0, 0, 10); sp.castShadow = true; sp.shadow.mapSize.set(2048, 2048); sp.shadow.radius = 6; sp.shadow.bias = -.002; sp.shadow.camera.near = 100; sp.shadow.camera.far = 900; s.add(sp, sp.target);
  const pt = new T.PointLight(0xffc27e, 9000, 260, 1.7); pt.position.set(-52, 70, -146); s.add(pt);
  s.userData.ambiance = a => { // 'soir' | 'nuit' | 'coucher' | 'dodo'
    const so = a === 'soir', dd = a === 'dodo', cc = a === 'coucher'; pf0.color.setScalar(dd ? .22 : cc ? .75 : so ? .95 : .78); ciel.map = so ? cSoir : cNuit; ciel.color.setScalar(dd ? .55 : 1); ciel.needsUpdate = true; rv.material.map = so ? h1 : h2;
    he.color.set(so ? 0xd6bcd6 : cc ? 0xd8ccc4 : 0xb4b2de); he.intensity = so ? 1.5 : cc ? 1.75 : dd ? .8 : 1.55; sp.intensity = dd ? .12 : cc ? .5 : so ? 3 : 2.9; sp.color.set(so ? 0xffcba0 : 0xffd8ae); pt.intensity = dd ? 0 : 9000; aj.material.color.set(dd ? 0x51506e : 0xffe6b8); amp.color.set(dd ? 0xa39cb0 : 0xffedc6);
  };
  return s;
}

/* ───────── 4. Mur nu (anges au mur) ───────── */
export function murNu() {
  const s = new T.Scene(), g = new T.Group(); s.add(g); s.background = new T.Color(0x8d7a78);
  const bois = parquet(); bois.repeat.set(2.4, 4); bois.rotation = 1.15; plan(g, 900, 900, 0, 0, 360, new T.MeshLambertMaterial({ map: bois }), { rx: -Math.PI / 2 });
  plan(g, 900, 270, 0, 135, -30, M(0xcfbdbb)); plan(g, 900, 700, 0, 240, 320, new T.MeshBasicMaterial({ map: plafond('#98796a', '#5a4642') }), { rx: Math.PI / 2 }); fenetre(g, 150, 130, 96, 96, -27, .22); halo(g, 120, 52, 160, -26.6, .8); boite(g, 900, 11, 4, 0, 5.5, -28, M(0xf0e2d8));
  plan(g, 50, 68, -44, 128, -28, new T.MeshLambertMaterial({ map: affiche('mont') }));
  const tap = tex(toile(512, 512, (c, w, h) => { c.fillStyle = '#2f6f68'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e9e2cf'; c.lineWidth = 12; c.strokeRect(24, 24, w - 48, h - 48); })); const t = boite(g, 170, 1.6, 90, -120, .9, 120, new T.MeshLambertMaterial({ map: tap })); t.rotation.y = .12;
  const bal = tex(toile(512, 256, (c, w, h) => { c.fillStyle = '#e0702a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#241510'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); for (const x of [0, 128, 256, 384, 512]) { c.moveTo(x, 0); c.lineTo(x, h); } c.stroke(); })); boule(g, 12, -104, 12, -8, new T.MeshLambertMaterial({ map: bal })).rotation.set(.3, .6, .2);
  s.add(new T.HemisphereLight(0xf0dcdc, 0x8a6a62, 1.35)); const sp = new T.SpotLight(0xffe9d4, 3.4, 0, .5, 1, 0); sp.position.set(210, 240, 330); sp.target.position.set(20, 125, -30); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.radius = 6; sp.shadow.bias = -.002; sp.shadow.camera.near = 80; sp.shadow.camera.far = 900; s.add(sp, sp.target); return s;
}
