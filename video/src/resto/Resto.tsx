// « Manger sain au resto » : personnage lumineux translucide, un mot à l'écran à la fois.
// Données : public/resto/mots.json (voix + temps par mot), public/resto/voix.wav.
import {AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import data from '../../public/resto/mots.json';
import '@fontsource/poppins/800.css';

const FPS = 30;
export const RESTO_FRAMES = Math.round((data.duree + 0.8) * FPS);
type W = {w: string; t: number; p: number};
const MOTS = data.mots as W[];
const PH = data.phrases.map((p) => Math.round(p.t * FPS));
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/** Image où le mot (préfixe, n-ième occurrence) est prononcé dans la phrase p. */
const at = (p: number, word: string, n = 1): number => {
	const hits = MOTS.filter((m) => m.p === p && norm(m.w).startsWith(norm(word)));
	const h = hits[n - 1] ?? hits[0];
	if (!h) throw new Error(`mot absent : ${word} (phrase ${p})`);
	return Math.round(h.t * FPS);
};

const ease = (f: number, a: number, b: number, from: number, to: number) =>
	interpolate(f, [a, b], [from, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

// --- états du personnage, image par image ----------------------------------------------
type Etat = {ventre: number; lumiere: number; teinte: number; muscle: number; flamme: number; affaisse: number};
const cles: [number, Etat][] = [
	[0, {ventre: 0.2, lumiere: 0.6, teinte: 0, muscle: 0, flamme: 0, affaisse: 0}],
	[at(0, 'gonfle'), {ventre: 0.2, lumiere: 0.6, teinte: 0, muscle: 0, flamme: 0, affaisse: 0}],
	[at(0, 'gonfle') + 12, {ventre: 1, lumiere: 0.5, teinte: 0, muscle: 0, flamme: 0, affaisse: 0.2}],
	[at(0, 'chute'), {ventre: 1, lumiere: 0.45, teinte: 0, muscle: 0, flamme: 0, affaisse: 0.3}],
	[at(0, 'chute') + 15, {ventre: 1, lumiere: 0.12, teinte: 0, muscle: 0, flamme: 0, affaisse: 1}],
	[PH[2], {ventre: 1, lumiere: 0.2, teinte: 0, muscle: 0, flamme: 0, affaisse: 0.8}],
	[at(2, 'plat'), {ventre: 1, lumiere: 0.4, teinte: 0.3, muscle: 0, flamme: 0, affaisse: 0.4}],
	[at(2, 'plat') + 14, {ventre: 0.05, lumiere: 0.75, teinte: 0.6, muscle: 0.1, flamme: 0, affaisse: 0}],
	[at(3, 'energie'), {ventre: 0.05, lumiere: 0.75, teinte: 0.6, muscle: 0.1, flamme: 0, affaisse: 0}],
	[at(3, 'energie') + 10, {ventre: 0.05, lumiere: 1, teinte: 1, muscle: 0.2, flamme: 0.3, affaisse: 0}],
	[PH[7], {ventre: 0.05, lumiere: 0.8, teinte: 0.8, muscle: 0.25, flamme: 0.1, affaisse: 0}],
	[at(7, 'resultat'), {ventre: 0, lumiere: 0.8, teinte: 0.8, muscle: 0.3, flamme: 0.1, affaisse: 0}],
	[at(7, 'resultat') + 14, {ventre: 0, lumiere: 1, teinte: 1, muscle: 1, flamme: 1, affaisse: 0}],
];
const etat = (f: number): Etat => {
	let i = 0;
	while (i < cles.length - 1 && cles[i + 1][0] <= f) i++;
	const [fa, a] = cles[i];
	const [fb, b] = cles[Math.min(i + 1, cles.length - 1)];
	const k = fb === fa ? 0 : Math.min(1, Math.max(0, (f - fa) / (fb - fa)));
	const s = k * k * (3 - 2 * k);
	const o = {} as Etat;
	(Object.keys(a) as (keyof Etat)[]).forEach((key) => (o[key] = a[key] + (b[key] - a[key]) * s));
	return o;
};

// --- fond : salle de restaurant floue -----------------------------------------------------
const Fond: React.FC<{f: number; lumiere: number}> = ({f, lumiere}) => {
	const bokeh = Array.from({length: 22}, (_, i) => {
		const x = (i * 397) % 1080;
		const y = 120 + ((i * 251) % 900);
		const r = 30 + ((i * 53) % 70);
		const dx = Math.sin(f / 90 + i) * 14;
		const c = i % 3 === 0 ? '255,190,110' : i % 3 === 1 ? '255,140,60' : '255,225,170';
		return <div key={i} style={{position: 'absolute', left: x + dx - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(circle, rgba(${c},${0.28 + 0.12 * lumiere}) 0%, rgba(${c},0) 70%)`}} />;
	});
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 35%, #4a2612 0%, #1c0c05 55%, #090403 100%)'}}>
			{bokeh}
			{/* table en bois */}
			<div style={{position: 'absolute', left: -40, right: -40, top: 1480, bottom: 0, background: 'linear-gradient(#6b3b1c, #3a1d0c 40%, #1a0c05)', boxShadow: '0 -8px 40px rgba(0,0,0,0.6)'}} />
			<div style={{position: 'absolute', left: -40, right: -40, top: 1480, height: 10, background: 'rgba(255,200,140,0.35)'}} />
		</AbsoluteFill>
	);
};

// --- personnage lumineux translucide -----------------------------------------------------
const Perso: React.FC<{e: Etat; f: number; scale?: number; x?: number}> = ({e, f, scale = 1, x = 540}) => {
	const dull = [190, 150, 120];
	const hot = [255, 150, 40];
	const gold = [255, 205, 80];
	const mix = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
	const base = e.teinte < 0.5 ? mix(dull, hot, Math.max(e.lumiere, e.teinte * 2)) : mix(hot, gold, (e.teinte - 0.5) * 2);
	const col = `rgb(${base.join(',')})`;
	const glow = 10 + 50 * e.lumiere;
	const souffle = Math.sin(f / 18) * 4;
	const m = e.muscle;
	const sh = 150 + 60 * m; // demi-largeur épaules
	const tw = 95 + 25 * m; // demi-largeur taille
	const ventre = 40 + 120 * e.ventre;
	const head = -e.affaisse * 40;
	const flammes = Array.from({length: 14}, (_, i) => {
		const ph = (f * 0.9 + i * 37) % 60;
		const xx = -sh + ((i * 83) % (sh * 2));
		return <ellipse key={i} cx={xx} cy={250 - ph * 9} rx={26 - ph * 0.35} ry={60 - ph * 0.8} fill="rgba(255,150,30,0.5)" opacity={e.flamme * (1 - ph / 60)} />;
	});
	return (
		<svg width={1080} height={1920} viewBox="-540 -700 1080 1920" style={{position: 'absolute', left: x - 540, top: 0, transform: `scale(${scale})`, transformOrigin: '50% 75%', filter: `drop-shadow(0 0 ${glow}px ${col}) drop-shadow(0 0 ${glow / 3}px ${col})`}}>
			<defs>
				<radialGradient id="peau" cx="50%" cy="40%" r="70%">
					<stop offset="0%" stopColor={col} stopOpacity={0.55 + 0.3 * e.lumiere} />
					<stop offset="100%" stopColor={col} stopOpacity={0.18} />
				</radialGradient>
				<radialGradient id="noyau" cx="50%" cy="50%" r="50%">
					<stop offset="0%" stopColor="#fff6d0" stopOpacity={e.lumiere} />
					<stop offset="100%" stopColor={col} stopOpacity={0} />
				</radialGradient>
			</defs>
			<g opacity={0.9}>{flammes}</g>
			<g transform={`translate(0 ${souffle})`}>
				{/* jambes */}
				<path d={`M ${-tw + 10} 330 Q ${-tw - 10} 620 ${-tw + 20} 880 L ${-tw + 85} 880 Q ${-25} 600 ${-10} 360 Z`} fill="url(#peau)" stroke={col} strokeWidth={4} />
				<path d={`M ${tw - 10} 330 Q ${tw + 10} 620 ${tw - 20} 880 L ${tw - 85} 880 Q ${25} 600 ${10} 360 Z`} fill="url(#peau)" stroke={col} strokeWidth={4} />
				{/* bras */}
				<path d={`M ${-sh + 10} -150 Q ${-sh - 60 - 40 * m} 60 ${-sh - 20} ${240 + 30 * e.affaisse} L ${-sh + 30} ${245 + 30 * e.affaisse} Q ${-sh + 20} 60 ${-sh + 60} -110 Z`} fill="url(#peau)" stroke={col} strokeWidth={4} />
				<path d={`M ${sh - 10} -150 Q ${sh + 60 + 40 * m} 60 ${sh + 20} ${240 + 30 * e.affaisse} L ${sh - 30} ${245 + 30 * e.affaisse} Q ${sh - 20} 60 ${sh - 60} -110 Z`} fill="url(#peau)" stroke={col} strokeWidth={4} />
				{/* torse */}
				<path d={`M ${-sh} -160 Q 0 -200 ${sh} -160 Q ${sh - 20} 40 ${tw + ventre * 0.6} 160 Q ${tw + ventre * 0.5} 300 ${tw} 360 L ${-tw} 360 Q ${-tw - ventre * 0.5} 300 ${-tw - ventre * 0.6} 160 Q ${-sh + 20} 40 ${-sh} -160 Z`} fill="url(#peau)" stroke={col} strokeWidth={5} />
				{/* ventre */}
				<ellipse cx={0} cy={210} rx={tw + ventre * 0.55} ry={70 + ventre * 0.6} fill="url(#peau)" stroke={col} strokeWidth={3} opacity={0.4 + e.ventre * 0.6} />
				{/* squelette */}
				<g stroke="#fff3dc" strokeOpacity={0.35 + 0.4 * e.lumiere} fill="none" strokeWidth={6} strokeLinecap="round">
					<line x1={0} y1={-170} x2={0} y2={330} />
					{[0, 1, 2, 3, 4, 5].map((i) => (
						<path key={i} d={`M -10 ${-110 + i * 38} Q ${-sh * 0.55} ${-100 + i * 38} ${-sh * 0.62} ${-60 + i * 40}`} />
					))}
					{[0, 1, 2, 3, 4, 5].map((i) => (
						<path key={'d' + i} d={`M 10 ${-110 + i * 38} Q ${sh * 0.55} ${-100 + i * 38} ${sh * 0.62} ${-60 + i * 40}`} />
					))}
					<path d={`M ${-tw + 20} 330 Q 0 290 ${tw - 20} 330`} />
					<line x1={-sh + 30} y1={-155} x2={sh - 30} y2={-155} />
				</g>
				{/* noyau lumineux */}
				<ellipse cx={0} cy={80} rx={150} ry={200} fill="url(#noyau)" />
				{/* tête */}
				<g transform={`translate(0 ${head}) rotate(${e.affaisse * 12} 0 -230)`}>
					<rect x={-38} y={-250} width={76} height={80} fill="url(#peau)" stroke={col} strokeWidth={4} />
					<ellipse cx={0} cy={-350} rx={105} ry={125} fill="url(#peau)" stroke={col} strokeWidth={5} />
					<ellipse cx={-38} cy={-360} rx={13} ry={e.affaisse > 0.6 ? 4 : 13} fill="#2a1406" />
					<ellipse cx={38} cy={-360} rx={13} ry={e.affaisse > 0.6 ? 4 : 13} fill="#2a1406" />
					<path d={`M -35 -290 Q 0 ${-290 + 25 - 45 * e.affaisse} 35 -290`} stroke="#2a1406" strokeWidth={7} fill="none" strokeLinecap="round" />
				</g>
			</g>
		</svg>
	);
};

// --- émoji qui apparaît -------------------------------------------------------------------
const Emoji: React.FC<{f: number; from: number; to?: number; e: string; x: number; y: number; size?: number; halo?: 'rouge' | 'vert' | 'or'; barre?: number}> = ({f, from, to = 99999, e, x, y, size = 200, halo, barre}) => {
	const {fps} = useVideoConfig();
	if (f < from || f > to + 8) return null;
	const s = spring({frame: f - from, fps, config: {damping: 11, stiffness: 160}});
	const out = ease(f, to, to + 8, 1, 0);
	const flot = Math.sin((f - from) / 12) * 8;
	const hc = halo === 'rouge' ? 'rgba(255,40,40,0.85)' : halo === 'vert' ? 'rgba(60,255,120,0.8)' : 'rgba(255,210,80,0.8)';
	const b = barre !== undefined ? ease(f, barre, barre + 8, 0, 1) : 0;
	return (
		<div style={{position: 'absolute', left: x - size / 2, top: y - size / 2 + flot, width: size, height: size, transform: `scale(${s * out})`, fontSize: size * 0.8, lineHeight: `${size}px`, textAlign: 'center', fontFamily: 'Noto Color Emoji', filter: halo ? `drop-shadow(0 0 30px ${hc}) drop-shadow(0 0 10px ${hc})` : 'drop-shadow(0 10px 20px rgba(0,0,0,0.5))'}}>
			{e}
			{b > 0 && <div style={{position: 'absolute', left: size * 0.05, top: size / 2 - 12, width: size * 0.9 * b, height: 24, background: '#ff2a2a', borderRadius: 12, transform: 'rotate(-35deg)', transformOrigin: '0 50%', boxShadow: '0 0 20px #ff2a2a'}} />}
		</div>
	);
};

// --- gros chiffre --------------------------------------------------------------------------
const Gros: React.FC<{f: number; from: number; to: number; t: string; c: string; y: number}> = ({f, from, to, t, c, y}) => {
	const {fps} = useVideoConfig();
	if (f < from || f > to) return null;
	const s = spring({frame: f - from, fps, config: {damping: 9, stiffness: 200}});
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', fontFamily: 'Poppins', fontWeight: 800, fontSize: 190, color: c, WebkitTextStroke: '10px #000', paintOrder: 'stroke', transform: `scale(${s})`, filter: `drop-shadow(0 0 30px ${c})`}}>{t}</div>
	);
};

// --- téléphone avec la carte scannée -------------------------------------------------------
const Telephone: React.FC<{f: number; from: number; scan: number; choix: number; to: number}> = ({f, from, scan, choix, to}) => {
	const {fps} = useVideoConfig();
	if (f < from || f > to + 10) return null;
	const s = spring({frame: f - from, fps, config: {damping: 14}});
	const out = ease(f, to, to + 10, 0, 1);
	const ligne = ease(f, scan, scan + 40, 0, 1);
	const ok = spring({frame: f - choix, fps, config: {damping: 10}});
	const plats = [
		['Burger frites', '🍔'],
		['Pâtes carbonara', '🍝'],
		['Poulet grillé & légumes', '🍗'],
		['Pizza 4 fromages', '🍕'],
	];
	return (
		<div style={{position: 'absolute', left: 560, top: 640, width: 440, height: 860, borderRadius: 60, background: '#111', border: '10px solid #2b2b2b', boxShadow: '0 30px 80px rgba(0,0,0,0.7), 0 0 60px rgba(255,170,60,0.35)', transform: `translateY(${(1 - s) * 900 + out * 900}px) rotate(${4 - 4 * s}deg)`, overflow: 'hidden', fontFamily: 'Poppins'}}>
			<div style={{position: 'absolute', inset: 14, borderRadius: 44, background: '#fbf6ee', overflow: 'hidden'}}>
				<div style={{padding: '40px 26px 10px', fontWeight: 800, fontSize: 30, color: '#1d1d1d'}}>Carte du jour</div>
				{plats.map(([n, e], i) => {
					const bon = i === 2;
					const lit = bon && f >= choix;
					return (
						<div key={n} style={{margin: '14px 20px', padding: '20px 18px', borderRadius: 22, background: lit ? '#e3fbe8' : '#fff', border: lit ? '4px solid #22c55e' : '4px solid #eee', display: 'flex', alignItems: 'center', gap: 14, fontSize: 24, fontWeight: 800, color: '#333', transform: lit ? `scale(${1 + 0.06 * ok})` : undefined, opacity: f >= choix && !bon ? 0.45 : 1}}>
							<span style={{fontFamily: 'Noto Color Emoji', fontSize: 40}}>{e}</span>
							<span style={{flex: 1}}>{n}</span>
							{lit && <span style={{color: '#fff', background: '#22c55e', borderRadius: 30, width: 46, height: 46, textAlign: 'center', lineHeight: '46px', transform: `scale(${ok})`}}>✓</span>}
						</div>
					);
				})}
				{ligne > 0 && ligne < 1 && <div style={{position: 'absolute', left: 0, right: 0, top: 100 + ligne * 560, height: 8, background: '#ff7a1a', boxShadow: '0 0 30px 10px rgba(255,122,26,0.6)'}} />}
			</div>
		</div>
	);
};

// --- sous-titre : un mot à la fois ---------------------------------------------------------
const CLES = new Set(['resto', 'gonfle', 'chute', 'sauces', 'pain', 'frites', 'sodas', 'calories', 'grillee', 'legumes', 'plat', 'legere', 'soda', 'eau', 'petillante', 'stable', 'sauce', 'part', 'gras', 'crudites', 'faim', 'lourd', 'carte', 'scanne', 'objectif', 'resultat', 'mieux', 'abonnetoi']);
const MotSeul: React.FC<{f: number}> = ({f}) => {
	const t = f / FPS;
	let i = -1;
	for (let k = 0; k < MOTS.length; k++) if (MOTS[k].t <= t) i = k;
	if (i < 0) return null;
	const m = MOTS[i];
	const fin = i + 1 < MOTS.length ? MOTS[i + 1].t : data.duree;
	if (t > fin + 0.4) return null;
	const w = m.w.replace(/[.,:!?]/g, '');
	if (!w) return null;
	const age = f - Math.round(m.t * FPS);
	const s = ease(age, 0, 3, 0.85, 1);
	const cle = CLES.has(norm(w));
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 1180, textAlign: 'center', fontFamily: 'Poppins', fontWeight: 800, fontSize: cle ? 104 : 92, color: cle ? '#ffd23f' : '#fff', WebkitTextStroke: '12px #000', paintOrder: 'stroke', textTransform: 'uppercase', transform: `scale(${s})`, letterSpacing: 1}}>
			{w}
		</div>
	);
};

const Son: React.FC<{at: number; n: string; v?: number}> = ({at, n, v = 0.3}) => (
	<Sequence from={Math.max(0, at)} durationInFrames={40} layout="none">
		<Audio src={staticFile(`sfx/${n}.wav`)} volume={v} />
	</Sequence>
);

export const Resto: React.FC = () => {
	const f = useCurrentFrame();
	const e = etat(f);
	// plans : léger zoom/recadrage à chaque phrase
	const p = PH.filter((x) => x <= f).length - 1;
	const zoom = 1 + 0.04 * Math.sin(p * 1.7) + ease(f - PH[Math.max(0, p)], 0, 90, 0, 0.03);
	const persoX = p === 6 ? 330 : 540;
	const persoScale = p === 6 ? 0.82 : 1;
	return (
		<AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
			<AbsoluteFill style={{transform: `scale(${zoom})`}}>
				<Fond f={f} lumiere={e.lumiere} />
				<Perso e={e} f={f} x={persoX} scale={persoScale} />

				{/* 0 : mauvais repas */}
				<Emoji f={f} from={at(0, 'resto') - 4} to={at(0, 'gonfle') - 2} e="🍔" x={300} y={1560} size={230} />
				<Emoji f={f} from={at(0, 'trois')} to={at(0, 'gonfle') - 2} e="🍟" x={560} y={1580} size={200} />
				<Emoji f={f} from={at(0, 'semaine')} to={at(0, 'gonfle') - 2} e="🥤" x={800} y={1560} size={220} />
				<Emoji f={f} from={at(0, 'chute')} to={PH[1] - 2} e="🪫" x={820} y={420} size={200} halo="rouge" />

				{/* 1 : les coupables */}
				<Emoji f={f} from={at(1, 'sauces')} to={PH[2] - 2} e="🥫" x={190} y={380} size={190} halo="rouge" />
				<Emoji f={f} from={at(1, 'pain')} to={PH[2] - 2} e="🥖" x={890} y={380} size={190} halo="rouge" />
				<Emoji f={f} from={at(1, 'frites')} to={PH[2] - 2} e="🍟" x={190} y={760} size={190} halo="rouge" />
				<Emoji f={f} from={at(1, 'sodas')} to={PH[2] - 2} e="🥤" x={890} y={760} size={190} halo="rouge" />
				<Gros f={f} from={at(1, 'doublent')} to={PH[2] - 2} t="×2" c="#ff3b3b" y={1460} />

				{/* 2 : grillade + légumes */}
				<Emoji f={f} from={at(2, 'viande')} to={PH[3] - 2} e="🥩" x={360} y={1580} size={220} halo="or" />
				<Emoji f={f} from={at(2, 'legumes')} to={PH[3] - 2} e="🥦" x={680} y={1590} size={210} halo="vert" />
				<Emoji f={f} from={at(2, 'frites')} to={PH[3] - 2} e="🍟" x={880} y={420} size={160} barre={at(2, 'frites') + 4} />
				<Emoji f={f} from={at(2, 'legere')} to={PH[3] - 2} e="✨" x={200} y={520} size={170} />

				{/* 3 : eau pétillante */}
				<Emoji f={f} from={at(3, 'soda')} to={PH[4] - 2} e="🥤" x={250} y={1580} size={190} barre={at(3, 'eau') - 4} />
				<Emoji f={f} from={at(3, 'eau')} to={PH[4] - 2} e="💧" x={760} y={1580} size={210} halo="or" />
				<Emoji f={f} from={at(3, 'energie')} to={PH[4] - 2} e="⚡" x={850} y={400} size={200} halo="or" />
				<Emoji f={f} from={at(3, 'barre')} to={PH[4] - 2} e="😴" x={210} y={420} size={160} barre={at(3, 'barre') + 4} />

				{/* 4 : sauce à part */}
				<Emoji f={f} from={at(4, 'sauce')} to={PH[5] - 2} e="🥣" x={760} y={1590} size={200} halo="or" />
				<Emoji f={f} from={at(4, 'mange')} to={PH[5] - 2} e="🍽️" x={330} y={1590} size={210} />
				<Gros f={f} from={at(4, 'moins')} to={PH[5] - 2} t="−50 %" c="#3cff7a" y={300} />

				{/* 5 : crudités */}
				<Emoji f={f} from={at(5, 'crudites')} to={PH[6] - 2} e="🥗" x={540} y={1590} size={240} halo="vert" />
				<Emoji f={f} from={at(5, 'dessert')} to={PH[6] - 2} e="🍰" x={860} y={420} size={170} barre={at(5, 'dessert') + 6} />

				{/* 6 : Menu But, en passant */}
				<Telephone f={f} from={at(6, 'carte') - 6} scan={at(6, 'scanne')} choix={at(6, 'direct')} to={PH[7] - 4} />

				{/* 7 : résultat */}
				<Emoji f={f} from={at(7, 'mieux')} to={PH[8] - 2} e="💪" x={860} y={420} size={200} halo="or" />

				{/* 8 : abonne-toi */}
				<Emoji f={f} from={PH[8] + 6} e="👉" x={200} y={420} size={190} />
			</AbsoluteFill>

			<MotSeul f={f} />

			<Audio src={staticFile('resto/voix.wav')} />
			<Audio src={staticFile('sfx/music.wav')} volume={0.08} loop />
			{PH.slice(1).map((x, i) => <Son key={i} at={x - 3} n="whoosh" v={0.2} />)}
			<Son at={at(1, 'doublent')} n="slam" v={0.25} />
			<Son at={at(4, 'moins')} n="slam" v={0.25} />
			<Son at={at(6, 'scanne')} n="sparkle" v={0.25} />
			<Son at={at(6, 'direct')} n="ding" v={0.3} />
			<Son at={at(7, 'resultat') + 4} n="sparkle" v={0.25} />
		</AbsoluteFill>
	);
};
