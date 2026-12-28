// Écran Grandimi, disposition de la capture Taller fournie, en orange, en français, en cm.
const W = 1080, H = 1920, X0 = 110, L = 860, OR = '#ff7a1a', c01 = x => Math.max(0, Math.min(1, x)), sort = x => 1 - Math.pow(1 - c01(x), 3), d = x => { x = c01(x); return x * x * (3 - 2 * x); };
const PTS = [[15, 171], [16, 174.9], [17, 177.8], [18, 179.3], [19, 180]];
export function ecran(C, t) {
  C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.fillStyle = '#0a0a0b'; C.fillRect(0, 0, W, H); const g = C.createRadialGradient(540, 340, 20, 540, 340, 760); g.addColorStop(0, 'rgba(255,122,26,.20)'); g.addColorStop(1, 'rgba(255,122,26,0)'); C.fillStyle = g; C.fillRect(0, 0, W, 1100);
  const e = sort(t / .45); C.globalAlpha = c01(t / .22); C.translate(0, 70 * (1 - e));
  const carte = (x, y, w, h, col = '#1a1a1c') => { C.fillStyle = col; C.beginPath(); C.roundRect(x, y, w, h, 42); C.fill(); };
  const txt = (s, x, y, f, col = '#fff', al = 'left') => { C.font = f; C.fillStyle = col; C.textAlign = al; C.textBaseline = 'middle'; C.fillText(s, x, y); return C.measureText(s).width; };
  // barre d'adresse
  C.fillStyle = '#2b2b2e'; C.beginPath(); C.roundRect(X0, 502, L, 96, 48); C.fill(); C.font = '700 52px Inter'; const wt = C.measureText('grandimi.com').width, xc = 540 - (wt + 52) / 2; C.fillStyle = '#d9d9de'; C.beginPath(); C.roundRect(xc, 545, 32, 26, 6); C.fill(); C.strokeStyle = '#d9d9de'; C.lineWidth = 5; C.beginPath(); C.arc(xc + 16, 545, 10, Math.PI, 0); C.stroke(); txt('grandimi.com', xc + 52, 552, '700 52px Inter');
  // tailles
  const w2 = (L - 26) / 2, x2 = X0 + w2 + 26, u = sort((t - .15) / .7); carte(X0, 622, w2, 184); carte(x2, 622, w2, 184, OR); txt('Taille actuelle', X0 + 38, 676, '500 38px Inter', '#b9b9bf'); txt('171 cm', X0 + 36, 748, '800 78px Inter'); txt('Taille prédite', x2 + 38, 676, '500 38px Inter', '#fff0e2'); txt(`${Math.round(171 + 9 * u)} cm`, x2 + 36, 748, '800 78px Inter');
  // optimise
  carte(X0, 828, L, 112); const ww = txt('Optimise de 5 cm', 510, 885, '700 48px Inter', '#fff', 'center'); C.save(); C.translate(510 + ww / 2 + 44, 885); C.strokeStyle = OR; C.lineWidth = 8; C.lineCap = C.lineJoin = 'round'; C.beginPath(); C.moveTo(-20, 18); C.lineTo(-4, 0); C.lineTo(7, 9); C.lineTo(27, -18); C.moveTo(11, -18); C.lineTo(27, -18); C.lineTo(27, -2); C.stroke(); C.restore(); C.strokeStyle = '#fff'; C.lineWidth = 6; C.lineCap = C.lineJoin = 'round'; C.beginPath(); C.moveTo(890, 878); C.lineTo(906, 894); C.lineTo(922, 878); C.stroke();
  // courbe
  const gy = 962, gh = 372; carte(X0, gy, L, gh); txt('Taille / Âge', X0 + 40, gy + 46, '600 38px Inter'); const fx = a => X0 + 74 + (a - 15) / 4 * (L - 148), fy = v => gy + gh - 74 - (v - 171) / 9 * (gh - 176), P = PTS.map(([a, v]) => [fx(a), fy(v)]);
  const tr = () => { C.moveTo(...P[0]); for (let i = 0; i < 4; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1], m = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(4, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, h = (x1 - x0) / 3; C.bezierCurveTo(x0 + h, y0 + m(i) * h, x1 - h, y1 - m(i + 1) * h, x1, y1); } }; const k = d((t - .3) / .9), xl = P[0][0] + (P[4][0] - P[0][0]) * k;
  C.save(); C.beginPath(); C.rect(0, gy, xl + (k >= 1 ? 40 : 0), gh); C.clip(); const q = C.createLinearGradient(0, gy + 100, 0, gy + gh - 74); q.addColorStop(0, 'rgba(255,122,26,.5)'); q.addColorStop(1, 'rgba(255,122,26,.08)'); C.beginPath(); tr(); C.lineTo(P[4][0], gy + gh - 74); C.lineTo(P[0][0], gy + gh - 74); C.closePath(); C.fillStyle = q; C.fill(); C.beginPath(); tr(); C.strokeStyle = OR; C.lineWidth = 9; C.stroke(); C.restore();
  PTS.forEach(([a, v], i) => { txt(a + ' ans', P[i][0], gy + gh - 34, '500 30px Inter', '#b9b9bf', 'center'); const r = sort((k - i / 4 + .04) / .08); if (r > 0) { C.fillStyle = OR; C.beginPath(); C.arc(...P[i], 17 * r, 0, 7); C.fill(); C.fillStyle = '#ffd9b8'; C.beginPath(); C.arc(...P[i], 8 * r, 0, 7); C.fill(); } });
  if (k >= 1) { const a = sort((t - 1.2) / .25); C.save(); C.globalAlpha = a; txt('180 cm', P[4][0] + 16, P[4][1] - 44, '800 38px Inter', '#ff9a4a', 'right'); C.restore(); }
  // rang et jauges
  carte(X0, 1356, L, 104); txt('Plus grand que 60 % de ton âge', 540, 1409, '700 44px Inter', '#fff', 'center');
  const j = (x, lib, pc, sup) => { carte(x, 1482, w2, 178); txt(lib, x + 36, 1526, '500 32px Inter', '#b9b9bf'); const p = pc * sort((t - .5) / .9), w = txt(`${Math.round(p)} %`, x + 34, 1584, '800 62px Inter'); if (sup) txt(sup, x + 34 + w + 16, 1592, '500 32px Inter', '#b9b9bf'); C.fillStyle = '#4a3222'; C.beginPath(); C.roundRect(x + 36, 1626, w2 - 72, 16, 8); C.fill(); C.fillStyle = OR; C.beginPath(); C.roundRect(x + 36, 1626, Math.max(16, (w2 - 72) * p / 100), 16, 8); C.fill(); };
  j(X0, 'Chances taille de rêve', 45, '(185 cm)'); j(x2, 'Croissance terminée', 95); C.restore();
}
