// Vidéo 2 : le scénario, la pièce, les cadrages et les textes d'une vidéo filmée, redessinés dans le style de la vidéo 1.
// Les mesures (positions, coupes, tailles de texte) sont relevées sur l'exemple, en repère 560×996, puis ramenées à 1080×1920.
import * as T from 'three';
import { face, profil, melange, l, L2, habiller } from './perso.js';
const E = 1080 / 560, c01 = x => Math.max(0, Math.min(1, x)), dou = x => { x = c01(x); return x * x * (3 - 2 * x); }, pal = (t, a, b) => dou((t - a) / (b - a)), sort = x => 1 - Math.pow(1 - c01(x), 3);
export const FOV_EX = 2 * Math.atan(498 / 775) * 180 / Math.PI;

/* ── la pièce ── coin du mur et du placard en (0,0,0), mur vers -x, placard vers +z */
export function piece() {
  const s = new T.Scene(), toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  let g0 = 11; const R = (a, b) => { g0 = g0 * 16807 % 2147483647; return a + g0 / 2147483647 * (b - a); }, B = (map, o = {}) => new T.MeshBasicMaterial({ ...(typeof map === 'number' ? { color: map } : { map }), ...o });
  const plan = (w, h, x, y, z, m, ry = 0, rx = 0) => { const q = new T.Mesh(new T.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); s.add(q); return q; };
  const boite = (w, h, d, x, y, z, m, bord = true) => { const geo = new T.BoxGeometry(w, h, d), q = new T.Mesh(geo, m); q.position.set(x, y, z); if (bord) q.add(new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: 0x15131a }))); s.add(q); return q; };
  // mur : chaud en haut, blanc bleuté en bas (lumière de la fenêtre)
  plan(420, 250, -210, 125, 0, B(toile(1024, 640, (c, w, h) => {
    let q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#b3935a'); q.addColorStop(.28, '#cfb57c'); q.addColorStop(.6, '#cfc6b2'); q.addColorStop(1, '#c3c7d3'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    q = c.createRadialGradient(w * .62, h * .95, 20, w * .62, h * .95, w * .5); q.addColorStop(0, 'rgba(232,238,250,.75)'); q.addColorStop(1, 'rgba(232,238,250,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    q = c.createLinearGradient(w * .86, 0, w, 0); q.addColorStop(0, 'rgba(240,214,150,0)'); q.addColorStop(1, 'rgba(240,214,150,.35)'); c.fillStyle = q; c.fillRect(0, 0, w, h * .8);
  })));
  plan(420, 400, -210, 250, 200, B(toile(512, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#8f8168'); q.addColorStop(1, '#a8997c'); c.fillStyle = q; c.fillRect(0, 0, w, h); })), 0, Math.PI / 2);
  plan(300, 400, 150, 250, 200, B(0x8f8168), 0, Math.PI / 2);
  // carrelage
  const car = toile(1024, 1024, (c, w, h) => { const n = 4, p = w / n; for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { const t = R(-9, 9), x = i * p + (j % 2) * p / 2; c.fillStyle = `rgb(${190 + t},${160 + t},${126 + t})`; c.fillRect(x, j * p, p, p); for (let k = 0; k < 12; k++) { c.fillStyle = `rgba(${R(0, 1) > .5 ? '222,196,162' : '150,118,84'},.10)`; c.beginPath(); c.ellipse(x + R(20, p - 20), j * p + R(20, p - 20), R(20, 60), R(8, 24), R(0, 3), 0, 7); c.fill(); } c.strokeStyle = '#7d654c'; c.lineWidth = 7; c.strokeRect(x, j * p, p, p); } }); car.repeat.set(4, 4);
  plan(560, 560, -130, 0, 250, B(car), 0, -Math.PI / 2);
  boite(420, 10, 2, -210, 5, 1, B(0x3f4452));
  // porte ouverte contre le mur, poignée, butoir
  boite(300, 203, 4, -253, 102, 6, B(0xe2dccd)); boite(6.5, 23, 1, -111, 112, 9, B(0xd4d6dc)); boite(15, 2.6, 2.6, -117, 119, 12, B(0xeef0f4)); boite(1.4, 4, 1, -111, 106, 10, B(0x24222a), false);
  const bu = new T.Mesh(new T.CylinderGeometry(5, 5.6, 4, 24), B(0x8d9098)); bu.position.set(-93, 2, 16); s.add(bu); const bu2 = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, .6, 24), B(0xd9dce2)); bu2.position.set(-93, 4.3, 16); s.add(bu2);
  // placard brun
  const bois = (a, b) => toile(512, 1024, (c, w, h) => { const q = c.createLinearGradient(0, 0, w * .3, h); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(${R(0, 1) > .5 ? '30,14,6' : '160,110,70'},${R(.04, .13)})`; c.lineWidth = R(1, 5); const x = R(0, w); c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + R(-14, 14), h * .3, x + R(-14, 14), h * .7, x + R(-8, 8), h); c.stroke(); } });
  const b1 = bois('#7a5432', '#5f3f28'), b2 = bois('#6b482c', '#4b3223'), pp = (z0, z1, y0, y1, m) => plan(z1 - z0, y1 - y0, 0, (y0 + y1) / 2, (z0 + z1) / 2, m, -Math.PI / 2);
  const noir = B(0x17130f); pp(0, 88, 0, 250, noir); for (const [a, b] of [[.6, 36.4], [37.6, 87.6]]) { pp(a, b, 138.4, 249.4, B(b1)).position.x = -.6; pp(a, b, 7, 135.6, B(b2)).position.x = -.6; }
  const chrome = toile(64, 16, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, 0); for (const [i, k] of [[0, '#6d675c'], [.25, '#f3efe4'], [.45, '#a9a294'], [.7, '#dcd6c8'], [1, '#5b564d']]) q.addColorStop(i, k); c.fillStyle = q; c.fillRect(0, 0, w, h); }); boite(4, 250, 5, -2, 125, 90.5, B(chrome));
  // miroir (reflet de la pièce) et tiroirs
  pp(93, 400, 62, 250, B(toile(1024, 768, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#77705f'); q.addColorStop(.35, '#8f8b7c'); q.addColorStop(1, '#a3a398'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#6a6455'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, 60); c.lineTo(0, 190); c.fill();
    c.fillStyle = '#bcbcb0'; c.strokeStyle = '#3a3831'; c.lineWidth = 6; c.fillRect(30, 300, 105, 480); c.strokeRect(30, 300, 105, 480); c.fillStyle = '#4a4a4a'; c.fillRect(48, 590, 10, 60); c.fillRect(48, 606, 34, 8);
    c.fillStyle = '#4a3222'; c.fillRect(215, 330, 420, 26); c.fillStyle = '#1d1a18'; c.fillRect(235, 356, 400, 420); c.strokeStyle = '#4a3222'; c.lineWidth = 14; c.strokeRect(235, 356, 400, 420); c.fillStyle = '#17130f'; c.fillRect(196, 0, 10, h); })));
  pp(93, 400, 0, 62, noir); for (const [y0, y1] of [[34, 60.5], [5, 32.5]]) pp(93.6, 400, y0, y1, B(b2)).position.x = -.6; boite(1.4, 1.4, 12, -1.6, 47, 112, B(0xd8d2c4), false);
  boite(3, 5, 400, -1, 2.5, 200, B(0x2b2420), false);
  return s;
}
export const exemple = L => {
  const { F, acteur, B } = L;
  const plans = (d, h) => ({ d: d / B, ...h, net: 1 });
  // caméra : position, direction au sol, pente, puis décalage et zoom d'image (repère 560)
  const vue = (p, d, pente, z = 1, tx = 0, ty = 0) => () => { const c = L.cam; c.position.set(...p); c.lookAt(p[0] + d[0] * 100, p[1] + pente * 100, p[2] + d[1] * 100); c.setViewOffset(1080, 1920, -tx * E, -ty * E, 1080, 1920); c.updateMatrixWorld(); };
  const debout = [[-132, 75, 258.5], [.338, -.941], .17], bond = [[-131, 40, 241], [.396, -.918], .334], sol = [[-180, 25, 227], [.661, -.75], .232];
  const pose = (x, y, k, f, o = {}) => acteur([0, 0, 0], f, { q: { x: x * E, y: y * E, s: k * E }, ...o });
  const ombre = (x, y, rx, ry = 9, a = .42) => { F.save(); F.globalAlpha = a; F.filter = 'blur(12px)'; F.fillStyle = '#2a1a10'; F.beginPath(); F.ellipse(x * E, y * E, rx * E, ry * E, 0, 0, 7); F.fill(); F.restore(); };
  const MUR = { mur: [-26, 5], murA: .34, murFlou: 30, murCol: 'rgb(74,60,56)' };
  const lueur = () => { F.save(); F.globalCompositeOperation = 'screen'; F.filter = 'blur(22px)'; const g = F.createLinearGradient(0, 1500, 0, 1850); g.addColorStop(0, 'rgba(255,240,214,0)'); g.addColorStop(.4, 'rgba(255,240,214,.62)'); g.addColorStop(1, 'rgba(255,240,214,0)'); F.fillStyle = g; F.beginPath(); F.ellipse(820, 1690, 34, 180, 0, 0, 7); F.fill(); F.beginPath(); F.ellipse(330, 1800, 90, 60, 0, 0, 7); F.globalAlpha = .4; F.fill(); F.restore(); };
  /* textes : police TikTok, tailles relevées */
  const EMO = '"Noto Color Emoji"', pol = t => `500 ${t}px TT, ${EMO}`;
  const nu = (txt, y, t = 71.6) => { F.save(); F.font = pol(t); F.textAlign = 'center'; F.textBaseline = 'middle'; F.lineJoin = 'round'; F.strokeStyle = '#000'; F.lineWidth = t * .15; const m = txt.match(/^(.*?)([⁉‼]\uFE0F?)?$/u), w1 = F.measureText(m[1]).width, w2 = m[2] ? F.measureText(m[2]).width : 0, x = 540 - w2 / 2; F.strokeText(m[1], x, y); F.fillStyle = '#fff'; F.fillText(m[1], x, y); if (w2) { F.textAlign = 'left'; F.fillText(m[2], x + w1 / 2, y); } F.restore(); };
  const boites = (lignes, t, px) => { F.save(); F.font = pol(t); F.textAlign = 'center'; F.textBaseline = 'middle'; F.fillStyle = '#fff'; const r = lignes.map(([s, y0, y1]) => { const w = F.measureText(s).width + px * 2; return [540 - w / 2, y0, w, y1 - y0]; }); F.beginPath(); for (const q of r) F.roundRect(...q, 18); F.fill();
    F.fillStyle = '#000'; lignes.forEach(([s, y0, y1, dy]) => F.fillText(s, 540, (y0 + y1) / 2 + (dy ?? 4))); F.restore(); };
  const exo = (a, b) => { nu(a, 913); nu(b, 998); };
  const TU = () => nu('TU VEUX GRANDIR⁉️', 956, 83.9);
  const COB0 = { tete: [57, 60], at: 8, ep: [41, 38], dos: [16, 24], ba: [-6, 14], gN: [-26, 10], cN: [-47, 11], pN: 3.0, gF: [-26, 14], cF: [-50, 14], pF: 3.0, coN: [17, 27], maN: [14, -3], coF: [48, 24], maF: [45, 3], amN: -.1, amF: 0, b: 'plat' };
  const COB1 = { ...COB0, tete: [28, 87], at: 34, ep: [23, 60], dos: [16, 38], ba: [0, 16], coN: [15, 28], maN: [14, -3], coF: [39, 32], maF: [44, 3] };
  const ENF0 = { tete: [48, 76], at: -38, ep: [31, 60], dos: [6, 57], ba: [-24, 40], gN: [-20, 9], cN: [-47, 12], pN: 3.05, gF: [-12, 12], cF: [-40, 14], pF: 3.05, coN: [38, 28], maN: [41, -4], coF: [50, 30], maF: [57, 0], amN: -.5, amF: -.3, b: 'plat' };
  const ENF1 = { ...ENF0, tete: [25, 20], at: -76, ep: [4, 32], dos: [-15, 40], ba: [-36, 24], coN: [24, 10], maN: [44, -7], coF: [36, 15], maF: [55, 0], amN: -.25, amF: -.1 };
  const JAM0 = { tete: [-24, 72], at: -26, ep: [-34, 45], dos: [-42, 29], ba: [-39, 11], gN: [0, 12], cN: [31, 5], pN: 1.25, gF: [2, 14], cF: [36, 8], pF: 1.25, coN: [-22, 24], maN: [-5, 19], coF: [-14, 28], maF: [2, 21], b: 'plat' };
  const JAM1 = { ...JAM0, tete: [-3, 47], at: -62, ep: [-20, 44], dos: [-37, 34], coN: [8, 37], maN: [33, 29], coF: [13, 39], maF: [38, 32], amN: -.2, amF: -.2 };
  const OR = '#ff7a1a';
  const liste = [
    [0, { dec: 'piece', cam: vue(...debout), im(t) { habiller(true); const k = pal(t, .88, 1.3), w = Math.sin(t * 7) * .7; ombre(285, 964, 105, 13);
      pose(285, 970, 4.97, c => face(c, { lj: 1.4, pg: [-16, 3.5], pd: [16, 3.5], b: 'plat', mg: L2([-23, 146 + w], [-27, 66], k), eg: L2([-42, 121], [-32, 90], k), amg: l(.2, -1.45, k), md: L2([27, 66], [28, 150], k), ed: L2([32, 90], [42, 124], k), amd: l(-1.7, 2.0, k), tmd: k > .5 ? 'doigt' : 'moufle' }), MUR); TU(); } }],
    [43 / 30, { dec: 'piece', zoom: 1.22, cam: vue(...debout, 1, -6, 145), im(t) { habiller(true); const w = Math.sin(t * 8.5) * 1.6;
      pose(280, 1228, 6.06, c => face(c, { lj: 1.4, pg: [-16, 3.5], pd: [16, 3.5], b: 'plat', ta: 1.5, mg: [-28, 66], eg: [-33, 90], md: [28, 149 + w], ed: [43, 124 + w * .4], amd: 2.0, tmd: 'doigt' }), MUR);
      boites([['Fais ces 4️⃣ exercices pour', 253, 351], ['grandir au maximum 🫡', 340, 426]], 64.6, 34); TU(); boites([['(Avant, je faisais 178 cm)', 1018, 1088]], 46.7, 25); } }],
    [98 / 30, { dec: 'piece', cam: vue(...debout, 1, -4, 13), im(t) { habiller(true); const o = pal(t, .15, .6), f = pal(t, 1.0, 1.4), m = (a, b, c) => L2(L2(a, b, o), c, f); ombre(272, 976, 105, 13);
      pose(272, 980, 4.97, c => face(c, { lj: 1.4, pg: [-16, 3.5], pd: [16, 3.5], b: 'plat', mg: m([-9, 85], [-25, 84], [-27, 66]), eg: m([-29, 88], [-31, 90], [-32, 90]), amg: l(l(.3, 3.3, o), 4.8, f), md: m([9, 85], [25, 84], [27, 66]), ed: m([29, 88], [31, 90], [32, 90]), amd: l(l(2.8, -.2, o), -1.7, f) }), MUR);
      boites([['ET JE GRANDIS ENCORE🫣', 752, 847]], 62.2, 34); } }],
    [144 / 30, { dec: 'piece', cam: vue(...bond), im(t) { habiller(true); const u = ((t + .3) / .62) % 1, h = u < .62 ? Math.sin(u / .62 * Math.PI) : 0, a = u >= .62 ? Math.sin((u - .62) / .38 * Math.PI) : 0; ombre(274, 972, 62 - h * 14, 9, .45 - h * .18);
      pose(272, 972 - h * 128, 4.56, c => face(c, { by: 64 - a * 7, ey: 113 - a * 8, th: 21.5 - a * 1.5, pg: [-9, 3.5 - h * 2], pd: [9, 3.5 - h * 2], dp: 0, b: 'plat', mg: [-15, 75 - a * 7], eg: [-31, 90 - a * 7], md: [15, 75 - a * 7], ed: [31, 90 - a * 7], amg: -.75, amd: -2.39 }), MUR); exo('SAUTS MASSAÏ', '3 x 20 sec'); } }],
    [259 / 30, { dec: 'piece', cam: vue(...sol), im(t) { habiller(true); const e = pal(t, .05, 1.05), r = Math.sin(t * 2) * .5 * e, p = melange(COB0, COB1, e); lueur(); ombre(250, 818, 210, 16); pose(280, 800, 5, c => profil(c, { ...p, tete: [p.tete[0], p.tete[1] + r] }, { brasDessus: true })); exo('LE COBRA', '3 x 30 sec'); } }],
    [365 / 30, { im: pub }],
    [407 / 30, { dec: 'piece', cam: vue(...sol, 1, -35, 5), im(t) { habiller(true); const e = pal(t, .1, 1.45), r = Math.sin(t * 2.2) * .6 * e, p = melange(ENF0, ENF1, e); lueur(); ombre(250, 822, 230, 16); pose(280, 800, 5, c => profil(c, { ...p, dos: [p.dos[0], p.dos[1] + r] }, { brasDessus: true })); exo('POSE DE L’ENFANT', '3 x 30 sec'); } }],
    [517 / 30, { dec: 'piece', cam: vue(...sol, 1, -60, 8), im(t) { habiller(true); const e = pal(t, .45, 1.75), r = Math.sin(t * 2.2) * .5 * e, p = melange(JAM0, JAM1, e); lueur(); ombre(270, 800, 230, 15); pose(280, 800, 5, c => profil(c, { ...p, dos: [p.dos[0], p.dos[1] + r] }, { brasDessus: true })); exo('ÉTIRE TES JAMBES', '3 x 30 sec'); } }],
  ];
  function pub() { tableau(); boites([['MA TAILLE ACTUELLE‼️', 987, 1095, 5]], 71.5, 38); }
  /* l'écran de l'exemple, carte pour carte, en orange ; descendu pour que l'adresse reste sous la barre de recherche de TikTok */
  function tableau() { // image fixe
    const Y = y => 372 + (y - 235) * .925, blanc = '#fff', gris = '#b9b9bd', u = 1, nb = (v, d = 1) => v.toFixed(d).replace('.', ','); F.save(); F.fillStyle = '#0a0a0a'; F.fillRect(0, 0, 1080, 1920);
    const carte = (x0, x1, y0, y1, col = '#1a1a1a') => { F.fillStyle = col; F.beginPath(); F.roundRect(x0, Y(y0), x1 - x0, Y(y1) - Y(y0), 54); F.fill(); };
    const txt = (s, x, y, t, g = 600, col = blanc, al = 'left', sx = 1) => { F.save(); F.translate(x, y); F.scale(sx, 1); F.font = `${g} ${t}px Manrope, ${EMO}`; F.fillStyle = col; F.textAlign = al; F.textBaseline = 'middle'; F.fillText(s, 0, 0); const w = F.measureText(s).width * sx; F.restore(); return w; };
    txt('grandimi.com', 57, 270, 82, 800); for (const x of [830, 969]) { F.fillStyle = '#1a1a1a'; F.beginPath(); F.arc(x, 270, 55, 0, 7); F.fill(); }
    F.strokeStyle = blanc; F.lineWidth = 6; F.lineCap = F.lineJoin = 'round'; F.beginPath(); F.moveTo(830, 292); F.lineTo(830, 249); F.moveTo(810, 268); F.lineTo(830, 248); F.lineTo(850, 268); F.stroke();
    F.save(); F.translate(969, 270); F.lineWidth = 5; F.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 2 * Math.PI, r = 24 + 4.6 * Math.tanh(3 * Math.cos(a * 8)); F[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } F.closePath(); F.stroke(); F.beginPath(); F.arc(0, 0, 8.5, 0, 7); F.stroke(); F.restore();
    carte(57, 519, 235, 510); carte(560, 1024, 235, 510, OR); txt('Taille actuelle', 111, Y(320), 41, 600, gris); txt('183 cm', 111, Y(416), 80, 800, blanc, 'left', 1.06); txt('Taille prédite', 616, Y(320), 41, 600, '#ffe6d2'); txt(`${nb(183 + 1.4 * u)} cm`, 616, Y(416), 80, 800, blanc, 'left', 1.06);
    carte(57, 1024, 553, 711); txt('Optimise de 2,3 cm 🧬 📈', 520, Y(635), 50, 600, blanc, 'center'); F.lineWidth = 6; F.beginPath(); F.moveTo(912, Y(633) - 8); F.lineTo(927, Y(633) + 8); F.lineTo(943, Y(633) - 8); F.stroke();
    carte(57, 1024, 754, 1332); txt('Taille / Âge', 125, Y(824), 40, 600);
    const xs = [136, 273, 409, 546, 683, 820, 957], ys = [1225, 1111, 1047, 975, 940, 915, 893].map(Y), tr = () => { F.moveTo(xs[0], ys[0]); for (let i = 1; i < 7; i++) { const h = (xs[i] - xs[i - 1]) * .45; F.bezierCurveTo(xs[i - 1] + h, ys[i - 1], xs[i] - h, ys[i], xs[i], ys[i]); } }, xl = 957;
    F.save(); F.beginPath(); F.rect(0, 0, xl + (xl > 950 ? 60 : 0), 1920); F.clip(); const g = F.createLinearGradient(0, Y(893), 0, Y(1225)); g.addColorStop(0, 'rgba(255,122,26,.34)'); g.addColorStop(1, 'rgba(255,122,26,.13)'); F.beginPath(); tr(); F.lineTo(957, Y(1225)); F.lineTo(136, Y(1225)); F.closePath(); F.fillStyle = g; F.fill(); F.beginPath(); tr(); F.strokeStyle = OR; F.lineWidth = 11; F.stroke(); F.restore();
    xs.forEach((x, i) => { if (x > xl + 2) return; F.fillStyle = OR; F.beginPath(); F.arc(x, ys[i], 19, 0, 7); F.fill(); F.fillStyle = '#ffd9b8'; F.beginPath(); F.arc(x, ys[i], 8.5, 0, 7); F.fill(); }); ['19', '19,3', '19,7', '20', '20,3', '20,7', '21'].forEach((s, i) => txt(s, xs[i], Y(1282), 28, 600, gris, 'center'));
    carte(57, 1024, 1375, 1533); txt('Plus grand que 85,3 % de ton âge 🌍', 540, Y(1457), 47, 600, blanc, 'center');
    carte(57, 519, 1577, 1880); carte(560, 1024, 1577, 1880); txt('Chances taille de rêve', 92, Y(1646), 36, 600, gris); txt('Croissance terminée', 792, Y(1646), 38, 600, gris, 'center'); const w = txt(`${Math.round(45 * u)} %`, 111, Y(1738), 80, 800); txt('(185,4 cm)', 122 + w, Y(1752), 32, 600, gris); txt(`${nb(99.2 * u)} %`, 792, Y(1738), 80, 800, blanc, 'center');
    for (const [x, p, f] of [[116, .45, '#ffc79c'], [620, .992, '#ffc79c']]) { F.fillStyle = f; F.beginPath(); F.roundRect(x, Y(1806), 343, 32, 16); F.fill(); F.fillStyle = OR; F.beginPath(); F.roundRect(x, Y(1806), Math.max(32, 343 * p * u), 32, 16); F.fill(); } F.restore();
  }
  return { plans: liste.map(([d, h]) => plans(d, { ...h, fov: FOV_EX })), fin: 638 / 30 / B, pub };
};
