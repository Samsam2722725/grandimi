// Personnage animé qui parle (2D, SVG) : bouche synchronisée sur la voix, clignements,
// sourcils, balancement de tête, respiration, sous-titres mot par mot, objets qui apparaissent.
// Données : public/perso/<id>/timeline.json + voix.wav (scripts/perso_voix.py).
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, CalculateMetadataFunction, continueRender, delayRender, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

type Mot = {m: string; t: number};
type Ecran = {titre: string; gros: string; liste: string[]};
type Clip = {src: string; de: number; vitesse?: number};
type Ligne = {clip?: Clip; emoji?: string; ecran?: Ecran; texte: string; visuel: string; emotion: string; numero?: string; debut: number; fin: number; mots: Mot[]};
type Timeline = {accroche?: string; partage?: string; fps: number; frames: number; bouche: number[]; lignes: Ligne[]};
export type PersoProps = {video: string; timeline?: Timeline};

const FONT = 'Poppins';
const OUTRO = 2.6; // secondes de carte finale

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

// Fond animé « croissance » : toises qui défilent vers le haut, courbe de croissance qui se trace,
// pousses qui grandissent, flèches et « +1 cm » qui montent.
const Fond: React.FC<{f: number}> = ({f}) => {
	const defil = (f * 1.6) % 200;
	const graduations = (x: number, cote: 1 | -1) => Array.from({length: 14}, (_, i) => {
		const y = 1920 - i * 200 + defil;
		const cm = 145 + ((i + Math.floor((f * 1.6) / 200)) % 12) * 5;
		return (
			<g key={`${x}-${i}`} opacity={0.5}>
				<line x1={x} y1={y} x2={x + cote * 60} y2={y} stroke="#fdba74" strokeWidth={5} />
				{[1, 2, 3, 4].map((k) => <line key={k} x1={x} y1={y - k * 40} x2={x + cote * 28} y2={y - k * 40} stroke="#fdba74" strokeWidth={3} />)}
				<text x={x + cote * 75} y={y + 12} textAnchor={cote === 1 ? 'start' : 'end'} fontFamily={FONT} fontWeight={800} fontSize={34} fill="#fdba74">{cm}</text>
			</g>
		);
	});
	const cycle = 240, c = (f % cycle) / cycle;
	const trace = interpolate(c, [0, 0.7, 1], [0, 1, 1]);
	const fondu = interpolate(c, [0, 0.1, 0.85, 1], [0, 0.35, 0.35, 0]);
	const pousse = (x: number, d: number, h: number) => {
		const g = interpolate((f + d) % 300, [0, 220, 300], [0.15, 1, 1]);
		const sw = Math.sin((f + d) / 25) * 12;
		const top = 1920 - h * g;
		return (
			<g key={x} opacity={0.55}>
				<path d={`M${x} 1920 Q ${x + sw} ${(1920 + top) / 2} ${x + sw * 1.5} ${top}`} stroke="#4ade80" strokeWidth={10} fill="none" strokeLinecap="round" />
				{[0.35, 0.6, 0.85].filter((k) => k < g).map((k, i) => {
					const y = 1920 - h * k, cx = x + sw * k * 1.4, dir = i % 2 ? 1 : -1;
					return <ellipse key={k} cx={cx + dir * 30} cy={y} rx={34} ry={14} fill="#4ade80" transform={`rotate(${dir * -25} ${cx + dir * 30} ${y})`} />;
				})}
			</g>
		);
	};
	const montees = Array.from({length: 9}, (_, i) => {
		const per = 200 + (i % 3) * 50, p = ((f + i * 67) % per) / per;
		return {x: 120 + ((i * 263) % 840), y: 1900 - p * 1900, o: Math.sin(p * Math.PI), txt: i % 3 === 0};
	});
	return (
		<AbsoluteFill>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920">
				<defs>
					<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor="#140a06" />
						<stop offset="0.6" stopColor="#2e140a" />
						<stop offset="1" stopColor="#5a2410" />
					</linearGradient>
					<radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
						<stop offset="0" stopColor="#fb923c" stopOpacity="0.35" />
						<stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
					</radialGradient>
				</defs>
				<rect width={1080} height={1920} fill="url(#ciel)" />
				<circle cx={540} cy={900} r={560 + Math.sin(f / 30) * 30} fill="url(#halo)" />
				{/* courbe de croissance */}
				<g opacity={fondu}>
					{[0, 1, 2, 3, 4].map((i) => <line key={i} x1={140} y1={500 + i * 220} x2={940} y2={500 + i * 220} stroke="#f97316" strokeWidth={2} strokeDasharray="10 14" />)}
					<path d="M140 1380 C 330 1360 420 1200 540 1000 S 780 560 940 520" stroke="#fb923c" strokeWidth={12} fill="none" strokeLinecap="round"
						pathLength={1} strokeDasharray={1} strokeDashoffset={1 - trace} />
				</g>
				<rect x={0} y={0} width={14} height={1920} fill="#fdba74" opacity={0.35} />
				<rect x={1066} y={0} width={14} height={1920} fill="#fdba74" opacity={0.35} />
				{graduations(14, 1)}
				{graduations(1066, -1)}
				{montees.map((m, i) => m.txt
					? <text key={i} x={m.x} y={m.y} fontFamily={FONT} fontWeight={800} fontSize={40} fill="#a3e635" opacity={m.o * 0.6} textAnchor="middle">+1 cm</text>
					: <path key={i} d={`M${m.x} ${m.y} l-22 30 h14 v30 h16 v-30 h14z`} fill="#fdba74" opacity={m.o * 0.45} />)}
				{pousse(170, 0, 520)}
				{pousse(300, 90, 380)}
				{pousse(800, 160, 460)}
				{pousse(930, 40, 600)}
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

const Personnage: React.FC<{f: number; ouv: number; emo: string; parle: boolean}> = ({f, ouv, emo, parle}) => {
	const e = EMO[emo] ?? EMO.serieux;
	// clignement : toutes les ~2-4 s, durée 4 images
	const cycles = [0, 71, 150, 196, 290, 371, 420, 530, 611, 690, 744, 840, 930];
	const dt = Math.min(...cycles.map((c) => {
		const d = (f % 960) - c;
		return d >= 0 ? d : 999;
	}));
	const blink = dt < 5 ? [0.3, 0.05, 0.05, 0.4, 1][dt] : 1;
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
		<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', transform: 'translateX(-190px) scale(0.72)', transformOrigin: '50% 100%'}}>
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
			<g transform={`translate(${540 + n(f / 40, 9) * 6} ${470 + bob - respire * 0.4}) rotate(${tilt})`}>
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
						d={`M${s * 40} ${-38 + e.sourcil - ouv * 6} Q ${s * 70} ${-52 + e.sourcil - ouv * 8} ${s * 102} ${-36 + e.sourcil * 0.4}`}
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

const SousTitres: React.FC<{l: Ligne; t: number}> = ({l, t}) => {
	// groupes de 3 mots
	const groupes: Mot[][] = [];
	l.mots.forEach((m, i) => (i % 3 === 0 ? groupes.push([m]) : groupes[groupes.length - 1].push(m)));
	const g = [...groupes].reverse().find((x) => x[0].t <= t) ?? groupes[0];
	const debut = g[0].t;
	const s = Math.min(1, (t - debut) / 0.12);
	return (
		<div style={{position: 'absolute', top: 1330, width: '100%', textAlign: 'center', padding: '0 70px', boxSizing: 'border-box', transform: `scale(${0.85 + 0.15 * s})`}}>
			{g.map((m, i) => {
				const actif = m.t <= t;
				const cle = /\d|cm|erreurs|croissance|protéines|grandimi|commentaire|voûté|personne/i.test(m.m);
				return (
					<span key={i} style={{fontFamily: FONT, fontWeight: 800, fontSize: 66, lineHeight: 1.2, color: actif && cle ? '#facc15' : '#fff', opacity: actif ? 1 : 0.6,
						WebkitTextStroke: '11px #000', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,0.6)', marginRight: 16, textTransform: 'uppercase', display: 'inline-block'}}>
						{m.m}
					</span>
				);
			})}
		</div>
	);
};

export const Perso: React.FC<PersoProps> = ({video, timeline}) => {
	useFonts();
	const f = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	if (!timeline) return null;
	const t = f / fps;
	const ouvBrut = timeline.bouche[f] ?? 0;
	const ouv = Math.max(0, (ouvBrut + (timeline.bouche[f - 1] ?? 0)) / 2);
	const idx = timeline.lignes.findIndex((l, i) => t < (timeline.lignes[i + 1]?.debut ?? 1e9));
	const l = timeline.lignes[Math.max(0, idx)];
	const fl = f - Math.round(l.debut * fps);
	const parle = t < l.fin;
	const fin = timeline.lignes[timeline.lignes.length - 1].fin;
	// zoom « coup de poing » au début de chaque ligne, plus fort sur le choc
	const punch = l.emotion === 'choc' ? 0.12 : 0.05;
	const zoom = 1 + punch * Math.exp(-fl / 6) + interpolate(fl, [0, 150], [0, 0.04], {extrapolateRight: 'clamp'});
	const shake = l.emotion === 'choc' && fl < 10 ? Math.sin(fl * 3) * (10 - fl) * 1.5 : 0;
	const outro = t > fin + 0.2;
	return (
		<AbsoluteFill style={{background: '#000'}}>
			<Audio src={staticFile(`perso/${video}/voix.wav`)} />
			<Sequence from={0}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.2} /></Sequence>
			{timeline.lignes.map((x, i) => x.clip && i > 0 ? (<Sequence key={'w' + i} from={Math.max(0, Math.round(x.debut * fps) - 4)} durationInFrames={25}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} /></Sequence>) : null)}
			{timeline.lignes.map((x, i) => x.numero ? (
				<Sequence key={i} from={Math.round(x.debut * fps)} durationInFrames={20}><Audio src={staticFile('sfx/pop.wav')} volume={0.2} /></Sequence>
			) : null)}
			<AbsoluteFill style={{transform: `scale(${zoom}) translateX(${shake}px)`, transformOrigin: '50% 62%'}}>
				<Fond f={f} />
				<Personnage f={f} ouv={parle ? ouv : 0} emo={l.emotion} parle={parle} />
			</AbsoluteFill>
			{!outro && l.clip && (() => {
				const sp = spring({frame: fl, fps, config: {damping: 13, stiffness: 170}});
				return (
					<div style={{position: 'absolute', left: 800, top: 570 + Math.sin(f / 16) * 6, transform: `translate(-50%,-50%) rotate(${3 + Math.sin(f / 22) * 1.2}deg) scale(${0.9 + 0.1 * sp + 0.06 * Math.exp(-fl / 5)})`}}>
						<div style={{width: 450, height: 800, borderRadius: 54, border: '12px solid #1c1c22', overflow: 'hidden', background: '#000', boxShadow: '0 0 0 3px #3a3a44, 0 30px 80px rgba(0,0,0,0.6), 0 0 90px rgba(249,115,22,0.35)'}}>
							<Sequence from={Math.round(l.debut * fps)} layout="none"><OffthreadVideo key={idx} src={staticFile(`perso/${video}/clips/${l.clip.src}`)} startFrom={Math.round(l.clip.de * fps)} playbackRate={l.clip.vitesse ?? 1} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} /></Sequence>
						</div>
					</div>
				);
			})()}
			{!outro && !l.clip && <Visuel key={l.visuel + idx} v={l.visuel} f={fl} ecran={l.ecran} />}
			{!outro && l.emoji && fl > 6 && (
				<div style={{position: 'absolute', left: 540, top: 820, fontSize: 120, transform: `translate(-50%,-50%) scale(${spring({frame: fl - 6, fps, config: {damping: 8}})}) rotate(${Math.sin(f / 8) * 10}deg)`, opacity: interpolate(fl, [6, 10, 70, 80], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{l.emoji}</div>
			)}
			{l.numero && !outro && (
				<div style={{position: 'absolute', top: 1060, left: 0, width: '100%', textAlign: 'center'}}>
					<span style={{fontFamily: FONT, fontWeight: 800, fontSize: 60, color: '#fff', background: '#e11d48', borderRadius: 24, padding: '6px 30px', display: 'inline-block',
						transform: `scale(${spring({frame: fl, fps, config: {damping: 10}})}) rotate(-3deg)`}}>ERREUR {l.numero}/3</span>
				</div>
			)}
			{!outro && <SousTitres l={l} t={t} />}
			{outro && (
				<AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', background: `rgba(10,8,25,${interpolate(t - fin, [0.2, 0.6], [0, 0.85], {extrapolateRight: 'clamp'})})`}}>
					<div style={{fontFamily: FONT, fontWeight: 800, color: '#fff', fontSize: 96, transform: `scale(${spring({frame: f - Math.round((fin + 0.3) * fps), fps})})`, textAlign: 'center'}}>
						<div style={{fontSize: 58, marginBottom: 30, padding: '0 60px', textTransform: 'uppercase'}}>{timeline.accroche ?? 'Calcule ta taille finale'}</div>
						<div style={{background: 'linear-gradient(90deg,#ea580c,#fb923c)', borderRadius: 40, padding: '20px 50px'}}>grandimi.com</div>
					</div>
				</AbsoluteFill>
			)}
			{/* petit rappel du lien en bas pendant toute la vidéo */}
			{timeline.accroche && t < 3 && (
				<div style={{position: 'absolute', top: 70, width: '100%', textAlign: 'center', padding: '0 70px', boxSizing: 'border-box'}}>
					<span style={{fontFamily: FONT, fontWeight: 800, fontSize: 72, lineHeight: 1.15, color: '#111', background: '#fff', borderRadius: 24, padding: '10px 26px', display: 'inline-block', textTransform: 'uppercase',
						boxShadow: '0 12px 40px rgba(0,0,0,0.5)', transform: `scale(${t < 2.7 ? 1 : interpolate(t, [2.7, 3], [1, 0])}) rotate(-2deg)`}}>{timeline.accroche}</span>
				</div>
			)}
			{outro && timeline.partage && (
				<div style={{position: 'absolute', top: 1260, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 46, color: '#facc15', padding: '0 80px', boxSizing: 'border-box',
					opacity: interpolate(t - fin, [0.6, 0.9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{timeline.partage}</div>
			)}
			
			<div style={{display: 'none'}}>{durationInFrames}</div>
		</AbsoluteFill>
	);
};
