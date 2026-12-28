// VIDEO=2 → « 4 exercices » (sinon « 7 exercices »)
// node rendre.mjs <modules> <sortie> planche 0.5 3.2 …      → images isolées
// node rendre.mjs <modules> <sortie> tranche <i> <n>        → images i, i+n, … (30 i/s)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [mod, out, mode, ...a] = process.argv.slice(2), ici = path.dirname(new URL(import.meta.url).pathname); fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/m/') ? path.join(mod, u.slice(3)) : path.join(ici, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
await new Promise(r => s.on('listening', r));
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await nav.newPage();
p.on('pageerror', e => { console.error('ERREUR', e.message); }); p.on('console', m => m.type() === 'error' && console.error(m.text()));
await p.goto(`http://localhost:${s.address().port}/?v=${process.env.VIDEO || 1}`); await p.waitForFunction('window.ok', null, { timeout: 60000 });
const ecrit = async (t, n) => fs.writeFileSync(path.join(out, n), Buffer.from(await p.evaluate(t => window.img(t), t), 'base64'));
if (mode === 'planche') for (const t of a) await ecrit(+t, `t${(+t).toFixed(2).padStart(6, '0')}.jpg`);
else { const N = Math.round(await p.evaluate('DUREE') * 30), [i, n] = a.map(Number); for (let k = i; k < N; k += n) { const f = `${String(k).padStart(5, '0')}.jpg`; if (!fs.existsSync(path.join(out, f))) await ecrit(k / 30 + 1e-4, f); } }
await nav.close(); s.close();
