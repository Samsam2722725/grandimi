// Personnage animé qui parle (2D, SVG) : bouche synchronisée sur la voix, clignements,
// sourcils, balancement de tête, respiration, sous-titres mot par mot, objets qui apparaissent.
// Données : public/perso/<id>/timeline.json + voix.wav (scripts/perso_voix.py).
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, CalculateMetadataFunction, continueRender, delayRender, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

type Mot = {m: string; t: number};
type Ecran = {titre: string; gros: string; liste: string[]};
type Clip = {src: string; de: number; vitesse?: number; suite?: boolean};
type Ligne = {clip?: Clip; emoji?: string; ecran?: Ecran; texte: string; visuel: string; emotion: string; numero?: string; debut: number; fin: number; mots: Mot[]};
type Timeline = {accroche?: string; partage?: string; fps: number; frames: number; bouche: number[]; lignes: Ligne[]};
export type PersoProps = {video: string; timeline?: Timeline};

const FONT = 'Poppins';
const OUTRO = 0.4; // secondes de carte finale

export const calculatePersoMetadata: CalculateMetadataFunction<PersoProps> = async ({props}) => {
	const timeline: Timeline = await fetch(staticFile(`perso/${props.video}/timeline.json`)).then((r) => r.json());
	const fin = timeline.lignes[timeline.lignes.length - 1].fin;
	return {durationInFrames: Math.ceil((fin + OUTRO) * timeline.fps), props: {...props, timeline}};
};

const useFonts = () => {
	const [h] = useState(() => delayRender('fonts'));
	useEffect(() => {
		const f = [
			new FontFace(FONT, `url(${staticFile('fonts/poppins-latin-700-normal.woff2')})`, {weight: '700'}),
			new FontFace(FONT, `url(${staticFile('fonts/poppins-latin-800-normal.woff2')})`, {weight: '800'}),
		];
		Promise.all(f.map((x) => x.load())).then((l) => {
			l.forEach((x) => document.fonts.add(x));
			continueRender(h);
		});
	}, [h]);
};

// bruit doux déterministe
const n = (x: number, s = 1) => Math.sin(x * 1.3 + s) * 0.5 + Math.sin(x * 0.71 + s * 2.1) * 0.3 + Math.sin(x * 2.3 + s * 0.4) * 0.2;

// Fond « grandir » (recette de la vidéo à 15k) : bleu nuit → vert, règles graduées qui défilent vers le bas
// comme si la caméra montait (150 → 178 cm sur la durée), flèches et points qui montent, lueur douce.
const Fond: React.FC<{f: number; total: number; lx: number; ly: number}> = ({f, total, lx, ly}) => {
	const h = 150 + (28 * f) / Math.max(1, total);
	const PX = 42; // pixels par cm
	const regle = (x: number, cote: 1 | -1) => {
		const items = [];
		for (let cm = Math.floor(h - 26); cm <= Math.ceil(h + 26); cm++) {
			const y = 960 - (cm - h) * PX;
			const long = cm % 5 === 0;
			items.push(<line key={`l${x}${cm}`} x1={x} y1={y} x2={x + cote * (long ? 56 : 26)} y2={y} stroke="#cfe9ff" strokeWidth={long ? 5 : 3} opacity={0.55} />);
			if (long) items.push(<text key={`t${x}${cm}`} x={x + cote * 70} y={y + 12} textAnchor={cote === 1 ? 'start' : 'end'} fontFamily={FONT} fontWeight={800} fontSize={34} fill="#cfe9ff" opacity={0.6}>{cm}</text>);
		}
		return items;
	};
	const montees = Array.from({length: 14}, (_, i) => {
		const per = 260 + (i % 4) * 60, p = ((f + i * 53) % per) / per;
		return {x: 110 + ((i * 197) % 860), y: 1850 - p * 1700, o: Math.sin(p * Math.PI), fleche: i % 3 === 0};
	});
	return (
		<AbsoluteFill>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920">
				<defs>
					<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor="#0a1430" />
						<stop offset="0.5" stopColor="#0d2f45" />
						<stop offset="1" stopColor="#14583a" />
					</linearGradient>
					<radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
						<stop offset="0" stopColor="#7dd3fc" stopOpacity="0.32" />
						<stop offset="0.6" stopColor="#7dd3fc" stopOpacity="0.08" />
						<stop offset="1" stopColor="#7dd3fc" stopOpacity="0" />
					</radialGradient>
				</defs>
				<rect width={1080} height={1920} fill="url(#ciel)" />
				<circle cx={lx} cy={ly} r={520 + Math.sin(f / 35) * 20} fill="url(#halo)" />
				<rect x={0} y={0} width={10} height={1920} fill="#cfe9ff" opacity={0.3} />
				<rect x={1070} y={0} width={10} height={1920} fill="#cfe9ff" opacity={0.3} />
				{regle(10, 1)}
				{regle(1070, -1)}
				{montees.map((m, i) => m.fleche
					? <path key={i} d={`M${m.x} ${m.y} l-20 28 h13 v28 h14 v-28 h13z`} fill="#86efac" opacity={m.o * 0.35} />
					: <circle key={i} cx={m.x} cy={m.y} r={5} fill="#cfe9ff" opacity={m.o * 0.45} />)}
			</svg>
		</AbsoluteFill>
	);
};

const EMO: Record<string, {sourcil: number; inclin: number; largeur: number; coin: number}> = {
	serieux: {sourcil: -6, inclin: 8, largeur: 1, coin: 0},
	choc: {sourcil: -22, inclin: -4, largeur: 0.85, coin: -4},
	malin: {sourcil: -10, inclin: 14, largeur: 0.95, coin: 5},
	sourire: {sourcil: -12, inclin: 0, largeur: 0.95, coin: 7},
};

const Personnage: React.FC<{f: number; ouv: number; emo: string; parle: boolean; tf: string; fort: number}> = ({f, ouv, emo, parle, tf, fort}) => {
	const e = EMO[emo] ?? EMO.serieux;
	// clignement : toutes les ~2-4 s, durée 4 images
	const cycles = [0, 71, 150, 196, 290, 371, 420, 530, 611, 690, 744, 840, 930];
	const dt = Math.min(...cycles.map((c) => {
		const d = (f % 960) - c;
		return d >= 0 ? d : 999;
	}));
	const blink = (dt < 5 ? [0.3, 0.05, 0.05, 0.4, 1][dt] : 1) * (1 + fort * 0.25);
	const bob = n(f / 14) * (parle ? 3.2 : 1.2) + ouv * 2.5;
	const tilt = n(f / 30, 3) * 3 + e.inclin * 0.15;
	const respire = Math.sin(f / 22) * 6;
	const regard = n(f / 45, 5) * 6;
	const bouche = 5 + ouv * 32;
	const lw = 58 * e.largeur;
	const skin = '#e9b48f', skinD = '#c98d6c', hair = '#24160f';
	const boucles = Array.from({length: 26}, (_, i) => {
		const a = Math.PI * (1.05 + (i / 25) * 0.9);
		return {x: Math.cos(a) * (175 + (i % 3) * 12), y: -40 + Math.sin(a) * (165 + (i % 2) * 18), r: 46 + (i % 4) * 7};
	});
	return (
		<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', transform: tf, transformOrigin: '540px 470px'}}>
			<defs>
				<radialGradient id="peau" cx="0.45" cy="0.4" r="0.7">
					<stop offset="0" stopColor="#f3c6a3" />
					<stop offset="1" stopColor={skin} />
				</radialGradient>
				<linearGradient id="sweat" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#2a2a33" />
					<stop offset="1" stopColor="#121218" />
				</linearGradient>
				<linearGradient id="rim" x1="1" y1="0" x2="0" y2="0">
					<stop offset="0" stopColor="#ffb36b" stopOpacity="0.25" />
					<stop offset="0.35" stopColor="#ffb36b" stopOpacity="0" />
				</linearGradient>
			</defs>
			{/* torse */}
			<g transform={`translate(540 ${880 - respire * 0.3}) scale(1 ${1 + respire / 900})`}>
				<path d="M-600 1100 L-600 520 C-560 150 -330 40 -150 10 L150 10 C330 40 560 150 600 520 L600 1100Z" fill="url(#sweat)" />
				
				{/* capuche */}
				<path d="M-230 40 C-250 -60 -150 -120 0 -110 C150 -120 250 -60 230 40 C150 90 -150 90 -230 40Z" fill="#cfd0d6" />
				<path d="M-160 30 C-120 70 120 70 160 30" stroke="#9fa0a8" strokeWidth={10} fill="none" />
				<line x1={-60} y1={70} x2={-70} y2={230} stroke="#e6e6ea" strokeWidth={8} strokeLinecap="round" />
				<line x1={60} y1={70} x2={70} y2={230} stroke="#e6e6ea" strokeWidth={8} strokeLinecap="round" />
			</g>
			{/* tête */}
			<g transform={`translate(${540 + n(f / 40, 9) * 6} ${470 + bob - respire * 0.4 - fort * 26}) rotate(${tilt})`}>
				<rect x={-60} y={150} width={120} height={160} rx={40} fill={skinD} />
				{/* cheveux arrière */}
				{boucles.map((b, i) => <circle key={i} cx={b.x} cy={b.y + 20} r={b.r} fill={hair} />)}
				<ellipse cx={-178} cy={40} rx={30} ry={46} fill={skinD} />
				<ellipse cx={178} cy={40} rx={30} ry={46} fill={skinD} />
				<path d="M-170 -60 C-175 120 -110 225 0 235 C110 225 175 120 170 -60 C150 -170 -150 -170 -170 -60Z" fill="url(#peau)" />
				{/* lumière de contre-jour */}
				<path d="M150 -60 C170 60 140 170 60 220" stroke="#ffc38a" strokeWidth={10} fill="none" opacity={0.6} />
				{/* joues */}
				<ellipse cx={-105} cy={95} rx={34} ry={20} fill="#e88f7a" opacity={0.35} />
				<ellipse cx={105} cy={95} rx={34} ry={20} fill="#e88f7a" opacity={0.35} />
				{/* yeux */}
				{[-68, 68].map((x) => (
					<g key={x} transform={`translate(${x} 20) scale(1 ${blink})`}>
						<ellipse cx={0} cy={0} rx={30} ry={24} fill="#fff" />
						<circle cx={regard} cy={2} r={16} fill="#4a2e1c" />
						<circle cx={regard} cy={2} r={8} fill="#120b07" />
						<circle cx={regard + 6} cy={-5} r={5} fill="#fff" />
						<path d="M-32 -4 C-20 -26 20 -26 32 -4" stroke="#1a100b" strokeWidth={6} fill="none" />
					</g>
				))}
				{/* sourcils */}
				{[-1, 1].map((s) => (
					<path key={s}
						d={`M${s * 40} ${-38 + e.sourcil - ouv * 6 - fort * 14} Q ${s * 70} ${-52 + e.sourcil - ouv * 8 - fort * 16} ${s * 102} ${-36 + e.sourcil * 0.4}`}
						stroke={hair} strokeWidth={14} strokeLinecap="round" fill="none" />
				))}
				{/* nez */}
				<path d="M0 40 C-6 75 -22 92 -8 100 C0 104 10 102 18 96" stroke={skinD} strokeWidth={6} fill="none" strokeLinecap="round" />
				{/* bouche */}
				<g transform="translate(0 150)">
					<path d={`M${-lw} ${-e.coin} Q 0 ${bouche + 10} ${lw} ${-e.coin} Q 0 ${-6 + ouv * 4} ${-lw} ${-e.coin}Z`} fill="#5a1f22" />
					{ouv > 0.25 && <path d={`M${-lw * 0.7} ${-e.coin * 0.6 + 2} Q 0 ${8} ${lw * 0.7} ${-e.coin * 0.6 + 2}`} stroke="#fff" strokeWidth={9} fill="none" />}
					{ouv > 0.45 && <ellipse cx={0} cy={bouche * 0.7} rx={lw * 0.45} ry={bouche * 0.22} fill="#d4626a" />}
					<path d={`M${-lw} ${-e.coin} Q 0 ${-6 + ouv * 4} ${lw} ${-e.coin}`} stroke="#8a3b3a" strokeWidth={5} fill="none" />
				</g>
				{/* frange bouclée */}
				{Array.from({length: 9}, (_, i) => (
					<circle key={i} cx={-150 + i * 37} cy={-120 + Math.abs(i - 4) * 8 + n(f / 25, i) * 2} r={42 - Math.abs(i - 4) * 2} fill={hair} />
				))}
			</g>
		</svg>
	);
};

const Pop: React.FC<{children: React.ReactNode; x: number; y: number; f: number; rot?: number}> = ({children, x, y, f, rot = 0}) => {
	const {fps} = useVideoConfig();
	const s = spring({frame: f, fps, config: {damping: 9, stiffness: 160}});
	const flot = Math.sin(f / 12) * 8;
	return (
		<div style={{position: 'absolute', left: x, top: y + flot, transform: `translate(-50%,-50%) scale(${s}) rotate(${rot + Math.sin(f / 18) * 3}deg)`}}>
			{children}
		</div>
	);
};

const carte = (c: React.ReactNode, w = 300) => (
	<div style={{width: w, padding: 24, borderRadius: 36, background: 'rgba(255,255,255,0.96)', boxShadow: '0 20px 50px rgba(0,0,0,0.45)', fontFamily: FONT, fontWeight: 800, textAlign: 'center', color: '#1b1530'}}>{c}</div>
);

const Visuel: React.FC<{v: string; f: number; ecran?: Ecran}> = ({v, f, ecran}) => {
	if (v === 'ecran' && ecran) {
		const {fps} = useVideoConfig();
		return (
			<div style={{position: 'absolute', left: 875, top: 560 + Math.sin(f / 14) * 6, transform: `translate(-50%,-50%) rotate(${-5 + Math.sin(f / 20) * 1.5}deg) scale(${spring({frame: f, fps, config: {damping: 14}})})`}}>
				<div style={{width: 340, height: 640, borderRadius: 52, background: '#0d0b18', border: '12px solid #2b2840', boxShadow: '0 0 70px rgba(139,92,246,0.65)', fontFamily: FONT, color: '#fff', padding: '60px 28px', boxSizing: 'border-box', textAlign: 'center'}}>
					<div style={{height: 8, borderRadius: 4, background: '#2b2840', marginBottom: 40}}><div style={{width: '60%', height: '100%', borderRadius: 4, background: '#8b5cf6'}} /></div>
					<div style={{fontWeight: 800, fontSize: 38, lineHeight: 1.15}}>{ecran.titre}</div>
					{ecran.gros && <div style={{fontWeight: 800, fontSize: 88, color: '#a78bfa', marginTop: 50}}>{ecran.gros}</div>}
					{ecran.liste.map((x, i) => {
						const s = spring({frame: f - 10 - i * 8, fps, config: {damping: 14}});
						return <div key={i} style={{marginTop: 16, padding: '12px 8px', borderRadius: 20, background: i === 0 ? '#7c3aed' : '#221f33', fontWeight: 700, fontSize: 26, opacity: s, transform: `translateY(${(1 - s) * 30}px)`}}>{x}</div>;
					})}
					<div style={{position: 'absolute', bottom: 50, left: 0, width: '100%', fontWeight: 700, fontSize: 24, opacity: 0.75}}>grandimi.com</div>
				</div>
			</div>
		);
	}
	if (v === 'toise') {
		const h = interpolate(f, [8, 50], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
		return (
			<Pop x={880} y={520} f={f} rot={4}>
				<svg width={200} height={520} viewBox="0 0 200 520">
					<rect x={70} y={0} width={60} height={520} rx={12} fill="#f4e6c8" stroke="#8a6a3a" strokeWidth={4} />
					{Array.from({length: 26}, (_, i) => <line key={i} x1={70} y1={10 + i * 20} x2={i % 5 ? 95 : 115} y2={10 + i * 20} stroke="#8a6a3a" strokeWidth={4} />)}
					<rect x={40} y={430 - h * 260} width={120} height={16} rx={6} fill="#8b5cf6" />
					<text x={100} y={400 - h * 260} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={48} fill="#a3e635" stroke="#14301a" strokeWidth={3}>+{Math.round(h * 5)} cm</text>
				</svg>
			</Pop>
		);
	}
	if (v === 'alerte')
		return (
			<Pop x={390} y={600} f={f}>
				<svg width={260} height={230} viewBox="0 0 260 230">
					<path d="M130 10 L250 220 L10 220Z" fill="#ffcc00" stroke="#1a1a1a" strokeWidth={10} strokeLinejoin="round" />
					<text x={130} y={195} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={150} fill="#1a1a1a">!</text>
				</svg>
			</Pop>
		);
	if (v === 'lit')
		return (
			<Pop x={850} y={530} f={f} rot={-5}>
				{carte(<>
					<svg width={220} height={110} viewBox="0 0 220 110">
						<rect x={10} y={50} width={200} height={40} rx={10} fill="#6d5bd0" />
						<rect x={10} y={20} width={20} height={85} rx={6} fill="#4b3a9e" />
						<rect x={36} y={32} width={60} height={26} rx={12} fill="#fff" stroke="#ccc" strokeWidth={3} />
						<text x={160} y={38} fontFamily={FONT} fontWeight={800} fontSize={34} fill="#6d5bd0">Z z</text>
					</svg>
					<div style={{fontSize: 46, color: interpolate(f % 40, [0, 20, 40], [0, 1, 0]) > 0.5 ? '#e11d48' : '#1b1530'}}>&lt; 8 h</div>
				</>, 280)}
			</Pop>
		);
	if (v === 'dos') {
		const c = interpolate(Math.sin(f / 10), [-1, 1], [0, 1]);
		return (
			<Pop x={860} y={520} f={f}>
				{carte(<>
					<svg width={220} height={240} viewBox="0 0 220 240">
						<circle cx={70 + c * 40} cy={40} r={26} fill="#1b1530" />
						<path d={`M${70 + c * 40} 66 Q ${70 - c * 10} 140 90 220`} stroke="#1b1530" strokeWidth={16} fill="none" strokeLinecap="round" />
						<line x1={170} y1={20} x2={170} y2={230} stroke="#22c55e" strokeWidth={6} strokeDasharray="12 10" />
					</svg>
					<div style={{fontSize: 44, color: '#e11d48'}}>-3 cm</div>
				</>, 280)}
			</Pop>
		);
	}
	if (v === 'assiette')
		return (
			<Pop x={850} y={530} f={f} rot={6}>
				{carte(<>
					<svg width={230} height={150} viewBox="0 0 230 150">
						<ellipse cx={115} cy={80} rx={105} ry={62} fill="#f1f5f9" stroke="#cbd5e1" strokeWidth={6} />
						<ellipse cx={80} cy={75} rx={30} ry={22} fill="#fff" />
						<circle cx={80} cy={75} r={12} fill="#fbbf24" />
						<path d="M120 60 q40 -20 60 10 q10 30 -30 35 q-40 0 -30 -45Z" fill="#c2703d" />
						<rect x={110} y={95} width={50} height={14} rx={7} fill="#e5d3b3" />
					</svg>
					<div style={{fontSize: 38}}>Protéines</div>
				</>, 290)}
			</Pop>
		);
	if (v === 'telephone') {
		const p = interpolate(f, [10, 90], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
		return (
			<Pop x={840} y={560} f={f} rot={-6}>
				<div style={{width: 300, height: 560, borderRadius: 48, background: '#0d0b18', border: '10px solid #2b2840', boxShadow: '0 0 60px rgba(139,92,246,0.7)', fontFamily: FONT, color: '#fff', textAlign: 'center', padding: '50px 20px', boxSizing: 'border-box'}}>
					<div style={{fontWeight: 800, fontSize: 30}}>Ta taille finale</div>
					<div style={{fontWeight: 800, fontSize: 84, color: '#a78bfa', marginTop: 40}}>{p < 1 ? '…' : '?'}</div>
					<div style={{height: 18, borderRadius: 9, background: '#2b2840', marginTop: 40, overflow: 'hidden'}}>
						<div style={{width: `${p * 100}%`, height: '100%', background: 'linear-gradient(90deg,#7c3aed,#c084fc)'}} />
					</div>
					<div style={{fontWeight: 700, fontSize: 24, marginTop: 14}}>Analyse… {Math.round(p * 100)} %</div>
					<div style={{fontWeight: 700, fontSize: 22, marginTop: 150, opacity: 0.8}}>grandimi.com</div>
				</div>
			</Pop>
		);
	}
	if (v === 'commentaire')
		return (
			<Pop x={390} y={600} f={f}>
				<div style={{display: 'flex', gap: 18, alignItems: 'center', background: '#fff', borderRadius: 30, padding: '20px 30px', fontFamily: FONT, boxShadow: '0 20px 50px rgba(0,0,0,0.45)'}}>
					<div style={{width: 70, height: 70, borderRadius: 35, background: 'linear-gradient(135deg,#8b5cf6,#ec4899)'}} />
					<div>
						<div style={{fontWeight: 700, fontSize: 26, color: '#888'}}>toi</div>
						<div style={{fontWeight: 800, fontSize: 36, color: '#111'}}>comment atteindre ma taille max ??</div>
					</div>
				</div>
			</Pop>
		);
	return null;
};

const CLE = /taille|maximale|grandimi|1m85|questionnaire|parents|posture|important|étirements|80|routine|^z|repos|site/i;
// Sous-titres : 1 ou 2 mots à la fois (un mot long reste seul), à ~72 % de la hauteur.
const SousTitres: React.FC<{lignes: Ligne[]; t: number}> = ({lignes, t}) => {
	const groupes: Mot[][] = [];
	lignes.forEach((l) => {
		let cur: Mot[] = [];
		l.mots.forEach((m) => {
			const court = m.m.replace(/\W/g, '').length <= 4;
			if (cur.length === 0) cur.push(m);
			else if (cur.length === 1 && (court || cur[0].m.replace(/\W/g, '').length <= 3) && cur[0].m.length + m.m.length < 13) { cur.push(m); groupes.push(cur); cur = []; }
			else { groupes.push(cur); cur = [m]; }
		});
		if (cur.length) groupes.push(cur);
	});
	const gi = groupes.findIndex((g, i) => t >= g[0].t && t < (groupes[i + 1]?.[0].t ?? 1e9));
	if (gi < 0) return null;
	const g = groupes[gi];
	const d = t - g[0].t;
	const s = 0.8 + 0.2 * Math.min(1, d / 0.1);
	return (
		<div style={{position: 'absolute', top: 1340, width: '100%', textAlign: 'center', transform: `scale(${s})`}}>
			{g.map((m, i) => (
				<span key={i} style={{fontFamily: FONT, fontWeight: 800, fontSize: 78, color: CLE.test(m.m) ? '#fb923c' : '#fff', WebkitTextStroke: '8px #000', paintOrder: 'stroke fill',
					textShadow: '0 6px 0 rgba(0,0,0,0.55)', margin: '0 12px', textTransform: 'uppercase', display: 'inline-block'}}>{m.m.replace(/[,.:;]$/, '')}</span>
			))}
		</div>
	);
};

// Mots forts : zoom de 9 % en 0,5 s, saut du personnage, « pop ».
const MOTS_FORTS = /^(maximale|grandimi\.com|1m85|parents|posture|important|80|routine|Z)/i;

export const Perso: React.FC<PersoProps> = ({video, timeline}) => {
	useFonts();
	const f = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	if (!timeline) return null;
	const t = f / fps;
	const L = timeline.lignes;
	const ouv = Math.max(0, ((timeline.bouche[f] ?? 0) + (timeline.bouche[f - 1] ?? 0)) / 2);
	const idx = Math.max(0, L.findIndex((l, i) => t < (L[i + 1]?.debut ?? 1e9)));
	const l = L[idx];
	const fl = f - Math.round(l.debut * fps);
	const fin = L[L.length - 1].fin;
	const parle = t < l.fin;
	const boucle = false; // pas de carte de fin : la vidéo s'arrête avec la voix
	// mots forts (au plus un par ligne, le premier trouvé)
	const forts: number[] = [];
	L.forEach((x) => { const m = x.mots.find((w) => MOTS_FORTS.test(w.m)); if (m) forts.push(m.t); });
	const dF = Math.min(...forts.map((x) => (t >= x ? t - x : 99)));
	const fort = dF < 0.5 ? Math.sin((dF / 0.5) * Math.PI) : 0;
	const zoom = 1 + 0.09 * fort;
	// mode : personnage seul au centre, ou à gauche du téléphone
	const avecEcran = (i: number) => !!L[i]?.clip;
	let debutMode = 0;
	for (let i = idx; i >= 0; i--) { if (avecEcran(i) !== avecEcran(idx)) break; debutMode = L[i].debut; }
	const quiz = avecEcran(idx) && !boucle;
	const k0 = spring({frame: f - Math.round((boucle ? fin + 0.15 : debutMode) * fps), fps, config: {damping: 16, stiffness: 120}});
	const k = boucle ? 1 - k0 : quiz ? (debutMode === 0 ? 1 : k0) : 0;
	const hx = interpolate(k, [0, 1], [540, 300]), hy = interpolate(k, [0, 1], [820, 860]), sc = interpolate(k, [0, 1], [0.86, 0.74]);
	const tf = `translate(${hx - 540}px, ${hy - 470}px) scale(${sc})`;
	let idxClip = idx;
	while (idxClip > 0 && L[idxClip].clip?.suite) idxClip--;
	const debutClip = L[idxClip];
	const hook = timeline.accroche;
	const hookVisible = hook && (t < 3.2 || boucle);
	const hookS = t < 3.2 && !boucle ? (t < 2.9 ? spring({frame: f, fps, config: {damping: 12}}) : interpolate(t, [2.9, 3.2], [1, 0])) : boucle ? spring({frame: f - Math.round((fin + 0.15) * fps), fps, config: {damping: 12}}) : 0;
	return (
		<AbsoluteFill style={{background: '#000'}}>
			<Audio src={staticFile(`perso/${video}/voix.wav`)} />
			<Sequence from={0} durationInFrames={20}><Audio src={staticFile('sfx/pop.wav')} volume={0.18} /></Sequence>
			{L.map((x, i) => x.clip && !x.clip.suite && i > 0 && (x.clip.src !== L[i - 1].clip?.src || x.clip.de !== L[i - 1].clip?.de) ? (
				<Sequence key={'w' + i} from={Math.max(0, Math.round(x.debut * fps) - 4)} durationInFrames={25}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.13} /></Sequence>) : null)}
			{forts.map((x, i) => <Sequence key={'p' + i} from={Math.round(x * fps)} durationInFrames={15}><Audio src={staticFile('sfx/pop.wav')} volume={0.22} /></Sequence>)}
			{/* petit son sur chaque mot en orange (sauf s'il a déjà le « pop » du zoom) */}
			{L.flatMap((x) => x.mots).filter((m) => CLE.test(m.m) && !forts.some((y) => Math.abs(y - m.t) < 0.2)).map((m, i) => (
				<Sequence key={'c' + i} from={Math.round(m.t * fps)} durationInFrames={12}><Audio src={staticFile('sfx/tick.wav')} volume={0.2} /></Sequence>
			))}
			<AbsoluteFill style={{transform: `scale(${zoom})`, transformOrigin: '50% 50%'}}>
				<Fond f={f} total={durationInFrames} lx={hx} ly={hy + 80} />
				<div style={{position: 'absolute', inset: 0, WebkitMaskImage: 'linear-gradient(to bottom, #000 64%, transparent 82%)', maskImage: 'linear-gradient(to bottom, #000 64%, transparent 82%)'}}><Personnage f={f} ouv={parle && !boucle ? ouv : 0} emo={l.emotion} parle={parle} tf={tf} fort={fort} /></div>
				{l.clip && (
					<div style={{position: 'absolute', left: 750, top: 900, opacity: k, transform: `translate(-50%,-50%) translateX(${(1 - k) * 300}px) scale(${1 + 0.05 * Math.exp(-(f - Math.round(debutClip.debut * fps)) / 5)})`}}>
						<div style={{width: 380, height: 676, borderRadius: 48, border: '11px solid #15171c', overflow: 'hidden', background: '#000', boxShadow: '0 0 0 3px #3b3f48, 0 30px 70px rgba(0,0,0,0.55)'}}>
							<Sequence from={Math.round(debutClip.debut * fps)} layout="none"><OffthreadVideo key={idxClip} src={staticFile(`perso/${video}/clips/${l.clip.src}`)} startFrom={Math.round(debutClip.clip!.de * fps)} playbackRate={debutClip.clip!.vitesse ?? 1} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} /></Sequence>
						</div>
					</div>
				)}
			</AbsoluteFill>
			{!boucle && <SousTitres lignes={L} t={t} />}
			{hookVisible && (
				<div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', padding: '0 80px', boxSizing: 'border-box'}}>
					<span style={{fontFamily: FONT, fontWeight: 800, fontSize: 54, lineHeight: 1.15, color: '#111', background: '#fff', borderRadius: 22, padding: '14px 30px', display: 'inline-block', textTransform: 'uppercase',
						boxShadow: '0 12px 40px rgba(0,0,0,0.45)', transform: `scale(${hookS})`}}>{hook}</span>
				</div>
			)}
			{boucle && (
				<div style={{position: 'absolute', top: 1340, width: '100%', textAlign: 'center', transform: `scale(${spring({frame: f - Math.round((fin + 0.4) * fps), fps, config: {damping: 12}})})`}}>
					<span style={{fontFamily: FONT, fontWeight: 800, fontSize: 64, color: '#fff', background: 'linear-gradient(90deg,#ea580c,#fb923c)', borderRadius: 40, padding: '14px 44px', display: 'inline-block'}}>grandimi.com</span>
				</div>
			)}
		</AbsoluteFill>
	);
};
