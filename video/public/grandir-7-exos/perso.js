// Personnage articulé, oiseau et chat, dessinés en 2D (repère : centimètres, y vers le haut).
export const W = 1080, H = 1920;
export const nv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.c = c; return x; };
const X = nv(), Y = nv(), Z = nv();
const vide = c => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none'; c.clearRect(0, 0, W, H); };
export const l = (a, b, t) => a + (b - a) * t, L2 = (a, b, t) => [l(a[0], b[0], t), l(a[1], b[1], t)];
const rad = Math.PI / 180, hyp = Math.hypot;
export const melange = (a, b, t) => { const o = {}; for (const k in { ...a, ...b }) { const u = a[k] ?? b[k], v = b[k] ?? a[k]; o[k] = typeof u === 'number' && typeof v === 'number' ? l(u, v, t) : Array.isArray(u) && Array.isArray(v) ? u.map((q, i) => l(q, v[i], t)) : t < .5 ? u : v; } return o; };
// courbe adoucie passant près des articulations
function courbe(p, rond = .38) {
  if (p.length === 2) { const o = []; for (let i = 0; i <= 8; i++) o.push([...L2(p[0], p[1], i / 8), i / 8]); return o; }
  const o = [], n = p.length - 1; let a = p[0], ta = 0;
  for (let i = 1; i < n; i++) { const e = L2(p[i], p[i - 1], rond), f = L2(p[i], p[i + 1], rond), te = (i - rond) / n, tf = (i + rond) / n; for (let k = 0; k < 6; k++) o.push([...L2(a, e, k / 6), l(ta, te, k / 6)]); for (let k = 0; k < 10; k++) { const t = k / 10, u = 1 - t; o.push([u * u * e[0] + 2 * u * t * p[i][0] + t * t * f[0], u * u * e[1] + 2 * u * t * p[i][1] + t * t * f[1], l(te, tf, t)]); } a = f; ta = tf; }
  for (let k = 0; k <= 6; k++) o.push([...L2(a, p[n], k / 6), l(ta, 1, k / 6)]); return o;
}
const larg = (w, t) => { const n = w.length - 1, i = Math.min(n - 1, Math.floor(t * n)); return l(w[i], w[i + 1], t * n - i); };
export function membre(p, w, rond) { // tube effilé
  const c = courbe(p, rond), g = [], d = [], m = c.length;
  for (let i = 0; i < m; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(m - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], q = hyp(dx, dy) || 1, r = larg(w, c[i][2]); g.push([c[i][0] - dy / q * r, c[i][1] + dx / q * r]); d.push([c[i][0] + dy / q * r, c[i][1] - dx / q * r]); }
  const P = new Path2D(); g.forEach((q, i) => i ? P.lineTo(...q) : P.moveTo(...q)); d.reverse().forEach(q => P.lineTo(...q)); P.closePath();
  const e = c[m - 1], s = c[0], re = larg(w, 1), rs = larg(w, 0); P.moveTo(e[0] + re, e[1]); P.arc(e[0], e[1], re, 0, -6.2832, true); P.moveTo(s[0] + rs, s[1]); P.arc(s[0], s[1], rs, 0, -6.2832, true); return P;
}
const ell = (x, y, a, b, r = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, r, 0, 7); return p; };
const poly = (pts) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); return p; };
export function ik(a, b, l1, l2, s) { let dx = b[0] - a[0], dy = b[1] - a[1], d = hyp(dx, dy) || .01; const m = l1 + l2 - .05; if (d > m) d = m; const u = Math.atan2(dy, dx), c = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * s; return [a[0] + Math.cos(u + c) * l1, a[1] + Math.sin(u + c) * l1]; }

export const ENCRE = '#141421'; let SHORT = '#3a3f58', PLI = '#20243a', NOIR = false; const HAUT = '#2c2d39', CHAUS = '#e6eaf8';
// tenue noire : t-shirt, short, chaussettes blanches (vidéo 2)
export const habiller = n => { NOIR = n; SHORT = n ? '#1d1e27' : '#3a3f58'; PLI = n ? '#4a4c5e' : '#20243a'; };
const PEAU = '#f6f1ec', CHEV = '#15141e', GRIS = '#b7b3c4';
// une couche = contour + aplat + ombrage doux sur les bords
function couche(C, formes, teinte, o = {}) {
  const m = C.getTransform(), k = hyp(m.a, m.b), ep = o.ep ?? 1.25;
  C.save(); C.strokeStyle = o.encre || ENCRE; C.lineJoin = C.lineCap = 'round'; C.lineWidth = 2 * ep; for (const p of formes) C.stroke(p); C.restore();
  vide(X); X.setTransform(m); X.fillStyle = teinte; for (const p of formes) X.fill(p);
  if (o.ombre !== null) {
    vide(Y); Y.fillStyle = o.ombre || '#6f76ad'; Y.fillRect(0, 0, W, H); Y.globalCompositeOperation = 'destination-out'; Y.setTransform(m); Y.translate(o.dx ?? -.9, o.dy ?? .8); for (const p of formes) Y.fill(p);
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = 'source-atop'; X.globalAlpha = o.force ?? .85; X.filter = `blur(${(o.flou ?? 1.9) * k}px)`; X.drawImage(Y.c, 0, 0); X.filter = 'none'; X.globalAlpha = 1; X.setTransform(m);
  }
  X.globalCompositeOperation = 'source-atop'; X.lineCap = X.lineJoin = 'round'; if (o.detail) o.detail(X);
  C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.drawImage(X.c, 0, 0); C.restore();
}
const fil = (c, pts, col, w, a = 1) => { c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); c.restore(); };
const ray = { peau: '#6b1524', ombre: '#0b1f3f', encre: '#0b1c36' };
const os = (c, p, r, vif = false) => { const col = vif ? '#ffffff' : '#a9dff2'; if (vif) { c.save(); c.shadowColor = '#9beaff'; c.shadowBlur = 24; } for (let i = 0; i < p.length - 1; i++) { fil(c, [L2(p[i], p[i + 1], .07), L2(p[i], p[i + 1], .93)], '#0d2a4a', r * 2 + 1.1); fil(c, [L2(p[i], p[i + 1], .07), L2(p[i], p[i + 1], .93)], col, r * 2); } if (vif) c.restore(); for (const q of p) { c.fillStyle = '#0d2a4a'; c.beginPath(); c.arc(q[0], q[1], r * 1.35 + .5, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(q[0], q[1], r * 1.35, 0, 7); c.fill(); } };
const os2 = (c, w) => { os(c, [w[0], w[1]], .95); const [, a, b] = w, dx = b[0] - a[0], dy = b[1] - a[1], n = hyp(dx, dy) || 1; for (const s of [-1.1, 1.1]) { const p = [a[0] - dy / n * s, a[1] + dx / n * s], q = [b[0] - dy / n * s, b[1] + dx / n * s]; fil(c, [p, q], '#0d2a4a', 1.5); fil(c, [p, q], '#a9dff2', .85); } };
const fibres = (c, p, w) => { const q = courbe(p); for (let k = -4; k <= 4; k++) { const o = []; for (let i = 0; i < q.length; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = hyp(dx, dy) || 1; o.push([q[i][0] - dy / n * w * k * .2, q[i][1] + dx / n * w * k * .2]); } fil(c, o, k % 2 ? '#a02c38' : '#3d0a16', .42, .85); } };
const vertebres = (c, p, n, h, w, vif = 1) => { const q = courbe(p); c.save(); c.shadowColor = '#8fe6ff'; c.shadowBlur = 18 * vif; for (let i = 0; i < n; i++) { const t = (i + .5) / n * (q.length - 1), a = q[Math.floor(t)], b = q[Math.min(q.length - 1, Math.floor(t) + 1)], f = t - Math.floor(t), x = l(a[0], b[0], f), y = l(a[1], b[1], f), g = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(x, y); c.rotate(g); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-h / 2, -w / 2, h, w, h * .45); c.fill(); c.restore(); } c.restore(); };

/* ── visage et cheveux de face ── (repère : centre du crâne, rayon 17) */
function bouche(c, b, x = 0, y = -7.4, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k); c.strokeStyle = ENCRE; c.lineWidth = 1.5; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (b === 'sourire') { c.moveTo(-5.6, 1.3); c.quadraticCurveTo(0, -5, 5.6, 1.3); c.stroke(); }
  else if (b === 'triste') { c.moveTo(-4.6, -1.8); c.quadraticCurveTo(0, 1.8, 4.6, -1.8); c.stroke(); }
  else if (b === 'plat') { c.moveTo(-4, -.5); c.quadraticCurveTo(0, .4, 4, -.5); c.stroke(); }
  else if (b === 'vague') { c.moveTo(-5, -.6); c.quadraticCurveTo(-3, 2, -1.2, -.4); c.quadraticCurveTo(.6, -2.6, 2.2, -.2); c.quadraticCurveTo(3.6, 1.5, 5, -.4); c.stroke(); }
  else if (b === 'o') { c.ellipse(0, -.8, 2.9, 3.9, 0, 0, 7); c.fillStyle = '#3a0d14'; c.fill(); c.stroke(); }
  else if (b === 'dents') { c.roundRect(-6, -3.4, 12, 6, 2); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.lineWidth = .8; c.beginPath(); c.moveTo(-6, -.4); c.lineTo(6, -.4); for (const q of [-3, 0, 3]) { c.moveTo(q, -3.4); c.lineTo(q, 2.6); } c.stroke(); }
  else { c.moveTo(-6, 1.6); c.quadraticCurveTo(0, .4, 6, 1.6); c.quadraticCurveTo(5, -7, 0, -7); c.quadraticCurveTo(-5, -7, -6, 1.6); c.closePath(); c.fillStyle = '#5c0f18'; c.fill(); c.save(); c.clip(); c.fillStyle = '#ee6a6a'; c.beginPath(); c.ellipse(0, -6.6, 4, 3, 0, 0, 7); c.fill(); c.restore(); c.stroke(); }
  c.restore();
}
const joues = (c, xs, y, a) => { if (a <= 0) return; c.save(); c.globalAlpha *= a * .75; c.fillStyle = '#ff8f86'; for (const x of xs) { c.beginPath(); c.ellipse(x, y, 3.2, 1.9, 0, 0, 7); c.fill(); } c.restore(); };
const hautFace = poly([[-19.2, -6.0], [-20.8, 1.2], [-18.6, 3.4], [-21.0, 9.3], [-17.1, 10.6], [-17.7, 16.5], [-12.5, 16.0], [-10.8, 21.9], [-6.0, 19.2], [-2.8, 25.9], [1.5, 21.4], [7.8, 25.5], [8.9, 18.8], [15.4, 19.7], [14.7, 13.4], [20.3, 11.5], [18.2, 6.1], [21.4, 1.7], [19.0, -0.2], [19.3, -6.5], [15.6, 1.2], [13.6, -1.5], [10.6, 4.6], [8.0, -0.8], [4.7, 4.8], [1.5, -1.3], [-2.0, 5.0], [-5.2, -0.6], [-8.4, 4.4], [-11.3, -1.1], [-14.5, 2.1]]);
function teteFace(C, p, o) {
  C.save(); C.translate(p.x, p.y); C.rotate((p.a || 0) * rad); if (p.k) C.scale(p.k, p.k);
  couche(C, [ell(0, 0, 17.2, 17)], PEAU, { ombre: o.ombre, detail: c => { joues(c, [-10.5 + (p.tx || 0), 10.5 + (p.tx || 0)], -5.6, p.joues || 0); bouche(c, p.b || 'plat', p.tx || 0); } });
  if (p.larme) { C.fillStyle = '#79cdf5'; C.strokeStyle = ENCRE; C.lineWidth = 1; const q = new Path2D(`M0 5 C5 -3 4 -7 0 -7 C-4 -7 -5 -3 0 5Z`); C.save(); C.translate(19, 2 - p.larme * 9); C.scale(.95, .95); C.fill(q); C.stroke(q); C.restore(); }
  couche(C, [hautFace], CHEV, { ombre: '#2a3a72', force: .75, flou: 1.6, detail: c => { for (const [x, y, a, b] of [[-12, 13, -14, 3], [-5, 18, -7, 5], [2, 18, 2, 5], [9, 16, 11, 4], [15, 9, 16, 1]]) fil(c, [[x, y], [a, b]], '#34334a', .8); } });
  C.restore();
}
const hautProfil = poly([[13.5, 4.5], [17.3, 6.4], [14.9, 8.9], [17.7, 14.5], [11.8, 15.6], [11.7, 21.5], [5.5, 19.3], [1.1, 25.1], [-3.2, 20.2], [-10.0, 22.7], [-10.9, 16.7], [-17.9, 16.3], [-16.4, 10.1], [-22.2, 7.1], [-18.4, 2.5], [-22.6, -2.5], [-17.5, -4.7], [-18.6, -10.7], [-12.2, -10.2], [-10.0, -15.3], [-6.0, -7.1], [-4.3, -1.2], [-0.9, -5.8], [1.3, 1.4], [4.7, -3.4], [6.6, 3.4], [10.0, -1.5], [11.3, 4.0]]);
function teteProfil(C, p, o) {
  C.save(); C.translate(...p.p); C.rotate((p.a || 0) * rad); if (p.refl) C.scale(1, -1);
  couche(C, [ell(0, 0, 17, 17)], PEAU, { ombre: o.ombre, detail: c => { joues(c, [9.5], -4.6, p.joues || 0); bouche(c, p.b || 'plat', 11.6, -8.4, .62); } });
  C.scale(1.07, 1.07); couche(C, [hautProfil], CHEV, { ombre: '#2a3a72', force: .75, flou: 1.6, detail: c => { for (const [x, y, a, b] of [[-12, 11, -13, 0], [-5, 15, -7, 2], [3, 15, 3, 4], [9, 12, 11, 4]]) fil(c, [[x, y], [a, b]], '#34334a', .8); } });
  C.restore();
}
// main : type 'moufle' | 'poing' | 'ouverte', angle = direction des doigts
function main(C, p, a, type, o, miroir = 1) {
  C.save(); C.translate(...p); C.rotate(a - Math.PI / 2); C.scale(miroir, 1); const pe = o.rayon ? ray.encre : GRIS, om = { ombre: '#4d5277', ...o.c }, li = (c, t) => { if (!o.rayon) for (const [x, y, u, v] of t) fil(c, [[x, y], [u, v]], '#2b2c42', .85); };
  if (type === 'poing') { const q = new Path2D(); q.roundRect(-5, -4, 10.4, 10.6, 4); couche(C, [q], pe, { ...om, detail: c => li(c, [[-2.4, 6.4, -2.2, 2.8], [.3, 6.6, .3, 2.8], [2.9, 6.4, 2.7, 2.8]]) }); }
  else if (type === 'ouverte') { const q = new Path2D(); q.roundRect(-4.6, -4, 9.6, 16.4, 4.2); couche(C, [membre([[-3.6, -1], [-6.8, 4.6]], [2, 1.7]), q], pe, { ...om, detail: c => li(c, [[-2, 12, -1.9, 5], [.4, 12.4, .3, 4.6], [2.7, 12, 2.5, 5]]) }); }
  else if (type === 'doigt') { const q = new Path2D(); q.roundRect(-5, -4, 10.4, 10.2, 4); couche(C, [membre([[-2.6, 4], [-2.8, 16]], [2.2, 1.9]), q], pe, { ...om, detail: c => li(c, [[.2, 6.2, .2, 2.6], [2.8, 6, 2.7, 2.6]]) }); }
  else { const q = new Path2D(); q.moveTo(-3.9, -3); q.bezierCurveTo(-5.6, 3, -5, 8, -3.6, 11.4); q.quadraticCurveTo(-.4, 14.4, 2.9, 11.4); q.bezierCurveTo(4.8, 7, 4.6, 2, 3.9, -3); q.closePath(); couche(C, [membre([[3.2, 0], [5.6, 5.6]], [1.9, 1.5]), q], pe, { ...om, detail: c => li(c, [[-1.7, 12, -1.5, 6.4], [.9, 12.2, .8, 6.2]]) }); }
  C.restore();
}
// les extrémités (avant-bras, bas des jambes) s'assombrissent
const degrade = (c, a, b) => { const g = c.createLinearGradient(...a, ...b); g.addColorStop(.25, 'rgba(150,146,172,0)'); g.addColorStop(1, 'rgba(136,132,160,.78)'); c.save(); const dx = b[0] - a[0], dy = b[1] - a[1], n = hyp(dx, dy) || 1; c.strokeStyle = g; c.lineWidth = 12.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(b[0] + dx / n * 3, b[1] + dy / n * 3); c.stroke(); c.restore(); };
/* ── corps de face ── */
export const REPOS = { mg: [-25, 60], md: [25, 60], cg: -1, cd: 1, pg: [-7.6, 3.5], pd: [7.6, 3.5], bx: 0, by: 64, ex: 0, ey: 113, ta: 0, tx: 0, b: 'plat', joues: 0, abdos: 0, th: 21.5 };
export function face(C, q, o = {}) {
  const p = { ...REPOS, ...q }, R = o.rayon, peau = R ? ray.peau : PEAU, omb = R ? ray.ombre : undefined, base = { ombre: omb, encre: R ? ray.encre : ENCRE };
  const hg = [p.bx - 7, p.by - 2], hd = [p.bx + 7, p.by - 2], J = 29.32 + (p.lj || 0) / 2, gg = ik(hg, p.pg, J, J, p.kg ?? -1), gd = ik(hd, p.pd, J, J, p.kd ?? 1);
  const eg = [p.ex - 13, p.ey - 4.6], ed = [p.ex + 13, p.ey - 4.6], bg = p.eg || ik(eg, p.mg, p.lb || 26, p.lb || 26, p.cg), bd = p.ed || ik(ed, p.md, p.lb || 26, p.lb || 26, p.cd);
  const pied = (a, s) => p.pt ? membre([[a[0], a[1] + 1], [a[0] + s * 1.6, a[1] - 7]], [3.8, 2.7]) : membre([[a[0], a[1] + 1.2], [a[0] + s * 6 + (p.dp || 0), a[1] - 1.2]], [3.9, 3.2]);
  // jambes
  couche(C, [membre([hg, gg, p.pg], [6.9, 5.2, 3.9], .24), pied(p.pg, -1), membre([hd, gd, p.pd], [6.9, 5.2, 3.9], .24), pied(p.pd, 1)], peau, { ...base, detail: c => { if (R) { for (const w of [[hg, gg, p.pg], [hd, gd, p.pd]]) { fibres(c, w, 7); os(c, w, o.os === 'jambes' ? 1.6 : 1, o.os === 'jambes'); if (o.os !== 'jambes') { const d = L2(w[1], w[2], .5); fil(c, [[w[1][0] + 1.9, w[1][1] - 2], [d[0] + 2.4, d[1]], [w[2][0] + 1.7, w[2][1] + 2]], '#a9dff2', .8); } fil(c, [w[2], p.pt ? [w[2][0], w[2][1] - 6.5] : [w[2][0] + (w[2][0] < p.bx ? -5 : 5), w[2][1] - 1.4]], '#a9dff2', 1.1); } } else { degrade(c, gg, p.pg); degrade(c, gd, p.pd); fil(c, [[gg[0] - 2.4, gg[1] - 1], [gg[0] + 1.6, gg[1] - 2]], '#8b88a0', .6, .7); fil(c, [[gd[0] - 1.6, gd[1] - 2], [gd[0] + 2.4, gd[1] - 1]], '#8b88a0', .6, .7); } } });
  if (NOIR && !R) for (const [g, q, s] of [[gg, p.pg, -1], [gd, p.pd, 1]]) { const h = L2(g, q, .62); couche(C, [membre([h, q], [6, 5.4]), membre([[q[0], q[1] + 1.4], [q[0] + s * 7.4 + (p.dp || 0), q[1] - 1.4]], [5.2, 4.4])], CHAUS, { ombre: '#7f88b8', detail: c => fil(c, [[h[0] - 6, h[1] - 2.6], [h[0] + 6, h[1] - 2.6]], '#8d94bd', .8, .9) }); }
  const taille = p.by + 10, cx = l(p.bx, p.ex, .25);
  const torse = (() => { const t = new Path2D(); t.moveTo(p.ex - 13.4, p.ey - 5); t.quadraticCurveTo(p.ex - 12, p.ey + 1.6, p.ex - 5, p.ey + 2.4); t.lineTo(p.ex + 5, p.ey + 2.4); t.quadraticCurveTo(p.ex + 12, p.ey + 1.6, p.ex + 13.4, p.ey - 5); t.bezierCurveTo(l(cx, p.ex, .72) + 11.6, l(taille, p.ey, .62), l(cx, p.ex, .3) + 8.9, l(taille, p.ey, .4), cx + 8.8, taille - 6); t.lineTo(cx - 8.8, taille - 6); t.bezierCurveTo(l(cx, p.ex, .3) - 8.9, l(taille, p.ey, .4), l(cx, p.ex, .72) - 11.6, l(taille, p.ey, .62), p.ex - 13.4, p.ey - 5); t.closePath(); return t; })();
  const mus = o.muscles === 'epaules';
  if (!o.sansTete && p.arriere) teteFace(C, { x: p.ex + (p.tdx || 0), y: p.ey + p.th, a: p.ta, tx: p.tx, b: p.b, joues: p.joues, larme: p.larme, k: p.tk }, {});
  couche(C, [membre([eg, bg, p.mg], [4.9, 4.1, 3.3], .28), membre([ed, bd, p.md], [4.9, 4.1, 3.3], .28), torse], peau, { ...base, detail: c => {
    if (R) { for (const w of [[eg, bg, p.mg], [ed, bd, p.md]]) { fibres(c, w, 5); os2(c, w); } const col = [[p.ex, p.ey + 2], [l(p.bx, p.ex, .55), l(p.by, p.ey, .5)], [p.bx, p.by + 4]]; for (let k = -5; k <= 5; k++) fil(c, [[p.ex + k * 2.7, p.ey], [p.bx + k * 2.1, p.by]], k % 2 ? '#a8323c' : '#3d0a16', .5, .75); for (let i = 0; i < 6; i++) { const y = p.ey - 9 - i * 4.4, w = 11.5 - Math.abs(i - 2) * .9; for (const s of [-1, 1]) { c.strokeStyle = '#8fc9e4'; c.lineWidth = 1; c.beginPath(); c.moveTo(p.ex + s * 2, y + 2); c.quadraticCurveTo(p.ex + s * w, y + 2.6, p.ex + s * w * .92, y - 3); c.stroke(); } } vertebres(c, col, 13, 1.7 + (o.ecart || 0) * .25, 6.4, 1); c.fillStyle = '#6fb1d2'; c.beginPath(); c.moveTo(p.bx - 11, p.by + 7); c.quadraticCurveTo(p.bx, p.by - 1, p.bx + 11, p.by + 7); c.quadraticCurveTo(p.bx + 7, p.by - 6, p.bx, p.by - 5); c.quadraticCurveTo(p.bx - 7, p.by - 6, p.bx - 11, p.by + 7); c.fill(); }
    if (!R) { degrade(c, bg, p.mg); degrade(c, bd, p.md); }
    if (p.abdos > 0) { const a = p.abdos * .42, x = p.ex, y = p.ey; fil(c, [[x, y - 14], [x, taille + 1]], '#80829f', .7, a); for (const s of [-1, 1]) { c.save(); c.globalAlpha = a; c.strokeStyle = '#80829f'; c.lineWidth = .8; c.beginPath(); c.moveTo(x + s * 1, y - 14.5); c.quadraticCurveTo(x + s * 8, y - 18, x + s * 11.4, y - 11.5); c.stroke(); for (const d of [20, 26, 32]) { c.beginPath(); c.moveTo(x + s, y - d); c.quadraticCurveTo(x + s * 4, y - d - 1.4, x + s * 6, y - d + .4); c.stroke(); } c.restore(); } }
  } });
  if (mus) for (const [e, b, s] of [[eg, bg, -1], [ed, bd, 1]]) { const a = [e[0] - s * 5, e[1] - 1.5], z = L2(e, b, .74), an = Math.atan2(z[1] - a[1], z[0] - a[0]), d = hyp(z[0] - a[0], z[1] - a[1]); C.save(); C.translate(...a); C.rotate(an); C.globalAlpha = o.force ?? 1; C.shadowColor = '#ff5a3c'; C.shadowBlur = 26; const m = new Path2D(); m.moveTo(0, 0); m.quadraticCurveTo(d * .4, 7, d, 0); m.quadraticCurveTo(d * .4, -7, 0, 0); C.fillStyle = '#e0301f'; C.fill(m); C.shadowBlur = 0; C.strokeStyle = '#a01712'; C.lineWidth = .9; C.stroke(m); for (const k of [-2.6, -.9, .9, 2.6]) { C.beginPath(); C.moveTo(1.5, 0); C.quadraticCurveTo(d * .4, k * 1.8, d - 1.5, 0); C.strokeStyle = '#ff8f77'; C.lineWidth = .6; C.stroke(); } C.restore(); }
  if (NOIR && !R) { const mn = (e, b) => membre([e, L2(e, b, .66)], [6.6, 6.5]); couche(C, [mn(eg, bg), mn(ed, bd), torse], HAUT, { ombre: '#0b0b14', force: .8, detail: c => { for (const s of [-1, 1]) { fil(c, [[p.ex + s * 10.5, p.ey - 13], [p.ex + s * 9, p.ey - 5]], '#555768', .8, .8); fil(c, [[cx + s * 8, taille + 6], [cx + s * 3, taille + 9]], '#555768', .8, .7); } c.strokeStyle = '#555768'; c.lineWidth = .9; c.beginPath(); c.moveTo(p.ex - 6, p.ey + 1.6); c.quadraticCurveTo(p.ex, p.ey - 3.4, p.ex + 6, p.ey + 1.6); c.stroke(); } }); }
  // short
  const cu = (h, k) => { const t = L2(h, k, .47), dx = k[0] - h[0], dy = k[1] - h[1], n = hyp(dx, dy); return [[t[0] + dy / n * 8.6, t[1] - dx / n * 8.6], [t[0] - dy / n * 7.4, t[1] + dx / n * 7.4]]; };
  if (!R) { const a = cu(hg, gg), b = cu(hd, gd).reverse(), t = new Path2D(); t.moveTo(cx - 9.6, taille + .6); t.bezierCurveTo(cx - 10.5, taille - 4, p.bx - 14.4, p.by + 5, a[0][0] - .8, a[0][1]); t.lineTo(a[1][0], a[1][1] - .4); t.lineTo(p.bx, p.by - 7); t.lineTo(b[1][0], b[1][1] - .4); t.lineTo(b[0][0] + .8, b[0][1]); t.bezierCurveTo(p.bx + 14.4, p.by + 5, cx + 10.5, taille - 4, cx + 9.6, taille + .6); t.quadraticCurveTo(cx, taille - .6, cx - 9.6, taille + .6); t.closePath();
    couche(C, [t], SHORT, { ombre: '#171a2c', force: .75, detail: c => { fil(c, [[cx - 14, taille - 3], [cx, taille - 4], [cx + 14, taille - 3]], PLI, .9); fil(c, [[cx, taille - 4], [p.bx, p.by - 2]], PLI, 1.1); fil(c, [[p.bx, p.by - 2], [p.bx, p.by - 19]], ENCRE, 1.5); for (const s of [-1, 1]) { fil(c, [[p.bx + s * 1.5, p.by + 3], [p.bx + s * 9, p.by - 1.5]], PLI, .8, .85); fil(c, [[cx + s * 7, taille - 4], [p.bx + s * 12.5, p.by - 1]], PLI, .8, .85); const h = s < 0 ? a : b; fil(c, [[h[0][0], h[0][1] + 2], [h[1][0], h[1][1] + 2]], PLI, .8, .8); } } }); }
  const an = (b, m) => Math.atan2(m[1] - b[1], m[0] - b[0]);
  if (!p.sansMg) main(C, p.mg, p.amg ?? an(bg, p.mg), p.tmg || p.tm || 'moufle', { rayon: R, c: R ? { ...base } : {} }, 1);
  if (!p.sansMd) main(C, p.md, p.amd ?? an(bd, p.md), p.tmd || p.tm || 'moufle', { rayon: R, c: R ? { ...base } : {} }, -1);
  if (!o.sansTete && !p.arriere) teteFace(C, { x: p.ex + (p.tdx || 0), y: p.ey + p.th, a: p.ta, tx: p.tx, b: p.b, joues: p.joues, larme: p.larme, k: p.tk }, {});
  return { bg, bd };
}
/* ── corps de profil (regarde vers +x) ── */
export function profil(C, p, o = {}) {
  const R = o.rayon, peau = R ? ray.peau : PEAU, base = { ombre: R ? ray.ombre : undefined, encre: R ? ray.encre : ENCRE }, loin = { ...base, force: 1, dx: -1.6 };
  const pied = (c, g, d, k = 1) => { const a = d ?? Math.atan2(c[1] - g[1], c[0] - g[0]); return membre([c, [c[0] + Math.cos(a) * 10.5, c[1] + Math.sin(a) * 10.5]], [4.1 * k, 2.9 * k]); };
  const jambe = (h, g, c, d, b) => couche(C, [membre([h, g, c], [7.4, 5.5, 3.9], .28), pied(c, g, d)], peau, { ...b, detail: k => { if (R) { fibres(k, [h, g, c], 6.5); os(k, [h, g, c], 1.05); } else degrade(k, g, c); } }) || (NOIR && !R && couche(C, [membre([L2(g, c, .66), c], [5.7, 5]), pied(c, g, d, 1.2)], CHAUS, { ...b, ombre: '#7f88b8', detail: k => { const u = L2(g, c, .74), dx = c[0] - g[0], dy = c[1] - g[1], n = hyp(dx, dy) || 1; fil(k, [[u[0] - dy / n * 6, u[1] + dx / n * 6], [u[0] + dy / n * 6, u[1] - dx / n * 6]], '#8d94bd', .8, .9); } }));
  const bras = (e, k, m, b) => { couche(C, [membre([e, k, m], [4.9, 4.1, 3.2], .28)], peau, { ...b, detail: c => { if (R) { fibres(c, [e, k, m], 5); os2(c, [e, k, m]); } else degrade(c, k, m); } }); if (NOIR && !R) couche(C, [membre([e, L2(e, k, .7)], [6.9, 6.5])], HAUT, { ...b, ombre: '#0b0b14', force: .8 }); };
  const short = (h, g, b) => { if (R) return; const a = L2(h, p.dos, .36), z = L2(h, g, .5); couche(C, [membre([a, h, z], [8.9, 10.6, 9.6], .34)], SHORT, { ombre: '#171a2c', force: .75, ...b, detail: c => { const dx = z[0] - h[0], dy = z[1] - h[1], n = hyp(dx, dy), v = (t, d) => [l(h[0], z[0], t) - dy / n * d, l(h[1], z[1], t) + dx / n * d]; fil(c, [v(1.42, -11), v(1.42, 11)], PLI, .9, .9); fil(c, [v(.1, 6), v(1.1, 2)], PLI, .8, .85); fil(c, [v(.2, -7), v(1, -3)], PLI, .8, .85); const wx = p.dos[0] - h[0], wy = p.dos[1] - h[1], m = hyp(wx, wy); fil(c, [[a[0] + wx / m * 5.5 - wy / m * 11, a[1] + wy / m * 5.5 + wx / m * 11], [a[0] + wx / m * 5.5 + wy / m * 11, a[1] + wy / m * 5.5 - wx / m * 11]], PLI, .9, .9); } }); };
  const hF = p.baF || [p.ba[0] + 2, p.ba[1] + 1], eF = p.epF || [p.ep[0] + 3, p.ep[1] + 1];
  bras(eF, p.coF, p.maF, loin); main(C, p.maF, p.amF ?? Math.atan2(p.maF[1] - p.coF[1], p.maF[0] - p.coF[0]), p.tmF || 'moufle', { rayon: R, c: R ? base : {} });
  jambe(hF, p.gF, p.cF, p.pF, loin); short(hF, p.gF, { force: 1 });
  if (o.teteDerriere) teteProfil(C, { p: p.tete, a: p.at, b: p.b, joues: p.joues, refl: p.refl }, {});
  jambe(p.ba, p.gN, p.cN, p.pN, base);
  const cou = L2(p.ep, p.tete, .5), tor = [p.ba, p.dos, p.ep];
  couche(C, [membre(tor, [9.4, 8.6, 9.8], .5), membre([p.ep, cou], [7.4, 5])], peau, { ...base, detail: c => {
    if (R) { fibres(c, tor, 10); const q = courbe(tor, .5), s = o.dosCote ?? 1, dec = q.map((a, i) => { const u = q[Math.max(0, i - 1)], v = q[Math.min(q.length - 1, i + 1)], dx = v[0] - u[0], dy = v[1] - u[1], n = hyp(dx, dy) || 1; return [a[0] - dy / n * 4 * s, a[1] + dx / n * 4 * s]; }); for (let i = 12; i < dec.length - 2; i += 2) { const a = q[i]; fil(c, [dec[i], [a[0] * 2 - dec[i][0], a[1] * 2 - dec[i][1]]], '#8fc9e4', .9, .8); } vertebres(c, dec.filter((_, i) => i % 3 === 0), 13, 2, 6, 1.2); }
    if (o.muscles === 'torse') { const s = o.dosCote ?? 1; const at = (t, d) => { const q = courbe(tor, .5), i = Math.min(q.length - 2, Math.floor(t * (q.length - 1))), a = q[i], b = q[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], n = hyp(dx, dy) || 1; return [a[0] + dy / n * d * s, a[1] - dx / n * d * s, Math.atan2(dy, dx)]; }; c.globalAlpha = o.force ?? 1; for (const [t, d, a, b] of [[.8, 1.5, 9.6, 7], [.585, 3, 4.3, 5.4], [.455, 3, 4.2, 5.2], [.33, 3, 4, 5]]) { const u = at(t, d); c.save(); c.translate(u[0], u[1]); c.rotate(u[2]); c.fillStyle = '#e0301f'; c.strokeStyle = '#a01712'; c.lineWidth = .9; c.beginPath(); c.ellipse(0, 0, a, b, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#ff8f77'; c.lineWidth = .6; for (const k of [-.5, 0, .5]) { c.beginPath(); c.moveTo(-a * .8, b * k); c.quadraticCurveTo(0, b * k * 1.6, a * .8, b * k); c.stroke(); } c.restore(); } c.globalAlpha = 1; }
  } });
  if (NOIR && !R) couche(C, [membre(tor, [9.8, 9.2, 10.4], .5)], HAUT, { ombre: '#0b0b14', force: .8, detail: c => { const q = courbe(tor, .5), m = q[Math.floor(q.length * .45)], z = q[Math.floor(q.length * .7)]; for (const u of [m, z]) fil(c, [[u[0] - 3, u[1] - 6], [u[0] + 2, u[1] - 2]], '#555768', .8, .8); } });
  short(p.ba, p.gN, {});
  if (o.muscles === 'fessier') { const z = L2(p.ba, p.gN, .92), s = o.sousCuisse ?? 1, dx = z[0] - p.ba[0], dy = z[1] - p.ba[1], n = hyp(dx, dy), m = (t, d) => [l(p.ba[0], z[0], t) - dy / n * d * s, l(p.ba[1], z[1], t) + dx / n * d * s]; C.save(); C.globalAlpha = o.force ?? 1; C.shadowColor = '#ff5a3c'; C.shadowBlur = 26; C.fillStyle = '#e0301f'; C.strokeStyle = '#a01712'; C.lineWidth = .9; const g = new Path2D(); g.moveTo(...m(-.42, 3)); g.quadraticCurveTo(...m(0, 13.5), ...m(.95, 4.5)); g.quadraticCurveTo(...m(.2, 1.5), ...m(-.42, 3)); C.fill(g); C.shadowBlur = 0; C.stroke(g); for (const k of [4.4, 6.4, 8.4]) { C.beginPath(); C.moveTo(...m(-.34, 3.4)); C.quadraticCurveTo(...m(.05, k * 1.35), ...m(.86, 4.4)); C.strokeStyle = '#ff8f77'; C.lineWidth = .6; C.stroke(); } C.restore(); }
  const br = () => { bras(p.ep, p.coN, p.maN, base); main(C, p.maN, p.amN ?? Math.atan2(p.maN[1] - p.coN[1], p.maN[0] - p.coN[0]), p.tmN || 'moufle', { rayon: R, c: R ? base : {} }); };
  if (o.brasDessus) { if (!o.teteDerriere) teteProfil(C, { p: p.tete, a: p.at, b: p.b, joues: p.joues, refl: p.refl }, {}); br(); } else { br(); if (!o.teteDerriere) teteProfil(C, { p: p.tete, a: p.at, b: p.b, joues: p.joues, refl: p.refl }, {}); }
}
/* ── oiseau : ~20 cm, pattes en (0,0), regarde vers +x ── */
export function oiseau(C, o = {}) {
  C.save(); if (o.dir) C.scale(o.dir, 1); if (o.rot) C.rotate(o.rot); const s = o.k || 1; C.scale(s, s); const v = { ep: .75, ombre: '#c2700f', force: .8, flou: 1.1, dx: -.6, dy: .8 };
  if (!o.vole) for (const x of [-1.5, 2.2]) { fil(C, [[x, 4], [x + .3, .4]], ENCRE, 1); fil(C, [[x - 1.6, .2], [x + 2.6, .2]], ENCRE, 1); }
  couche(C, [poly([[-6, 9], [-15, 5.5], [-14.4, 8.8], [-16.4, 10.4], [-6, 13.4]])], '#f08a1c', v);
  const corps = new Path2D(); corps.moveTo(-8, 10); corps.bezierCurveTo(-7, 3, 3, 1, 7, 6.4); corps.bezierCurveTo(10, 11, 9.6, 14, 9.6, 17); corps.bezierCurveTo(9.6, 23.4, .8, 23.6, -.4, 17.6); corps.bezierCurveTo(-1.6, 14.4, -6, 14, -8, 10); corps.closePath();
  couche(C, [poly([[1.4, 21], [.4, 25.6], [3.2, 23.4], [4.4, 27], [6, 23], [8.4, 24.6], [7.2, 20.6]])], '#ffb52e', v);
  couche(C, [poly([[8.6, 18.4], [14.6, 16.4], [8.8, 14.6]])], '#f0561c', { ...v, ombre: '#96280c' });
  couche(C, [corps], '#ffcb3d', { ...v, detail: c => { c.fillStyle = '#fff0b8'; c.beginPath(); c.ellipse(5, 8, 4.6, 5.4, .3, 0, 7); c.fill(); c.fillStyle = '#ff9360'; c.globalAlpha = .8; c.beginPath(); c.ellipse(4, 14.4, 1.9, 1.2, 0, 0, 7); c.fill(); c.globalAlpha = 1; if (o.dort) { c.strokeStyle = ENCRE; c.lineWidth = .9; c.beginPath(); c.moveTo(4.4, 17.6); c.quadraticCurveTo(6, 16.4, 7.6, 17.6); c.stroke(); } else { c.fillStyle = ENCRE; c.beginPath(); c.arc(6, 17.8, 1.55, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(6.6, 18.5, .55, 0, 7); c.fill(); } } });
  C.save(); C.translate(1, 11.4); C.rotate(-(o.aile || 0) * 1.7); couche(C, [poly([[2, 1.6], [-1, 3.2], [-7, 1.6], [-12.4, -2.6], [-8.6, -2.6], [-9, -4.6], [-4.6, -3.8], [-1.6, -4]])], '#f49a1f', { ...v, detail: c => { fil(c, [[-1, 0], [-8, -1.8]], '#b9620d', .7); } }); C.restore(); C.restore();
}
/* ── chat roux : ~46 cm, regarde vers +x ── */
export function chat(C, o = {}) {
  const v = { ombre: '#30323f', force: .7, flou: 1.6 }, r = '#747684', f = '#4a4c5a', ph = o.pas || 0, ar = o.dos || 0; C.save(); if (o.dir) C.scale(o.dir, 1); if (o.k) C.scale(o.k, o.k);
  if (o.dort) { couche(C, [membre([[-16, 9], [0, 13], [15, 8]], [9, 11.5, 8], .5)], r, { ...v, detail: c => { for (const x of [-12, -5, 2, 9]) fil(c, [[x, 26], [x + 2, 15]], f, 2); } }); couche(C, [membre([[-20, 6], [-8, 2.6], [10, 3]], [3, 3.2, 3], .5)], r, { ...v, detail: c => { for (const x of [-14, -6, 2]) fil(c, [[x, 6], [x, 0]], f, 1.8); } }); tete(17, 9, -8, true); C.restore(); return; }
  const patte = (x, y, d, b) => couche(C, [membre([[x, y], [x + d * .4 - 1, y * .5], [x + d, 2.4]], [4.2, 3.4, 3]), ell(x + d + 1.6, 2.4, 3.8, 2.6)], b ? '#5d5f6d' : r, v);
  const y1 = 19 + ar * 1.5, y2 = 19 + ar * .8, s = Math.sin(ph), k = Math.cos(ph); patte(-11, y1 - 2, s * 4.6, 1); patte(13, y2 - 2, -s * 4.6, 1);
  couche(C, [membre([[-15, y1], [-24, 26 + ar * 3], [-21 + s * 2, 40 + k * 2], [-26 + s * 3, 46]], [3.4, 3, 2.8, 2.4], .5)], r, { ...v, detail: c => { for (const y of [30, 35, 40, 45]) fil(c, [[-30, y], [-16, y + 1]], f, 1.8); } });
  couche(C, [membre([[-13, y1], [0, 19 + ar * 11], [14, y2]], [8, 8.6, 7.8], .5)], r, { ...v, detail: c => { for (const x of [-11, -5, 1, 7]) fil(c, [[x, 42 + ar * 8], [x + 1.5, 20 + ar * 8]], f, 2);  } });
  patte(-14, y1 - 2, -s * 4.6); patte(11, y2 - 2, s * 4.6); tete(21, 27 + (o.th ?? 0) - ar * 5, (o.ta || 0) - ar * 14, o.ferme); C.restore();
  function tete(x, y, a, ferme) { C.save(); C.translate(x, y); C.rotate(a * rad); couche(C, [poly([[-8.4, 4], [-8, 14], [-1.6, 8.6]]), poly([[8.4, 4], [8.4, 13.8], [2, 8.6]])], r, v); couche(C, [ell(0, 1, 10.4, 8.9)], r, { ...v, detail: c => { fil(c, [[0, 11], [0, 5.6]], f, 1.8); fil(c, [[-4, 11], [-3.2, 6]], f, 1.6); fil(c, [[4, 11], [3.2, 6]], f, 1.6); c.fillStyle = '#8f919e'; c.beginPath(); c.ellipse(1, -3.6, 5, 3.6, 0, 0, 7); c.fill(); if (ferme) { c.strokeStyle = ENCRE; c.lineWidth = 1; for (const q of [-4, 5]) { c.beginPath(); c.moveTo(q - 2.2, 1.4); c.quadraticCurveTo(q, -.4, q + 2.2, 1.4); c.stroke(); } } else for (const q of [-4, 5]) { c.fillStyle = '#ffc53d'; c.beginPath(); c.ellipse(q, 1.4, 2.5, 2.7, 0, 0, 7); c.fill(); c.fillStyle = ENCRE; c.beginPath(); c.ellipse(q + .5, 1.4, 1.4, 2.1, 0, 0, 7); c.fill(); } c.fillStyle = '#e79aa0'; c.beginPath(); c.moveTo(-.4, -1.4); c.lineTo(2.4, -1.4); c.lineTo(1, -3); c.fill(); c.strokeStyle = ENCRE; c.lineWidth = .8; c.beginPath(); c.moveTo(-1.4, -4); c.quadraticCurveTo(0, -5.2, 1, -3.4); c.quadraticCurveTo(2, -5.2, 3.4, -4); c.stroke(); } }); for (const q of [-1, 1]) for (const d of [0, 1]) fil(C, [[1 + q * 6, -2.6 - d * 1.4], [1 + q * 14, -2 - d * 3.4]], ENCRE, .55); C.restore(); }
}
