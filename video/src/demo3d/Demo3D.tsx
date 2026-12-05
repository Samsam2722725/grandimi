import React, {useEffect, useState} from 'react';
import {
	AbsoluteFill,
	Audio,
	cancelRender,
	continueRender,
	delayRender,
	getInputProps,
	interpolate,
	OffthreadVideo,
	Sequence,
	spring,
	staticFile,
	useCurrentFrame,
} from 'remotion';
import data51 from '../../public/demo3d/data.json';
import data30 from '../../public/demo3d/data30.json';

/**
 * Témoignage : personne animée qui parle (seule au début, puis à gauche) + téléphone 3D à droite
 * qui montre le questionnaire. Sous-titres simples juste sous le menton.
 */
const data: any = getInputProps().version === '30' ? data30 : data51;
const VOIX: string = data.voix ?? 'demo3d/voix.wav';
const ECRAN: string = data.ecran ?? 'demo3d/ecran.mp4';
const FPS = 30;
const PHONE_IN = Math.round(data.phoneIn * FPS);
const ZOOMS = (data.zooms as number[][]).map(([a, b]) => [Math.round(a * FPS), Math.round(b * FPS)]);
const COUPES = (data.coupes as number[]).map((c) => Math.round(c * FPS));
export const DUREE = data.frames as number;
const vol = data.vol as number[];
const mots = (() => {
	const out: {t: number; m: string; s?: number}[] = [];
	(data.mots as {t: number; m: string; s?: number}[]).forEach((w) => {
		const m = w.m.replace(/[«»]/g, '').trim();
		if (!m) return;
		const prev = out[out.length - 1];
		if (prev && (/^[.,!?%]/.test(m) || /^\d+$/.test(prev.m)) && prev.s === w.s) prev.m += (/^[.,!?]/.test(m) ? '' : ' ') + m;
		else out.push({...w, m});
	});
	return out;
})();

/* Position de la personne : centrée au début, puis à gauche et plus petite quand le téléphone arrive. */
const HEAD_X = 540;
const CHIN_Y = 1185;
const ORIG_Y = 1000;
const usePlacement = () => {
	const f = useCurrentFrame();
	const p = spring({frame: f - PHONE_IN, fps: FPS, config: {damping: 15}});
	const s = interpolate(p, [0, 1], [1, 0.78]);
	const tx = interpolate(p, [0, 1], [0, -255]);
	const ty = interpolate(p, [0, 1], [0, 40]);
	return {p, s, tx, ty, chinY: ORIG_Y + (CHIN_Y - ORIG_Y) * s + ty, headX: HEAD_X + tx};
};

const Fond: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg,#120a24 0%,#3a1b55 45%,#a3463a 85%,#e07a3c 100%)'}}>
			{[...Array(8)].map((_, i) => (
				<div
					key={i}
					style={{
						position: 'absolute',
						left: ((i * 137) % 1080) + Math.sin((f + i * 40) / 50) * 30,
						top: 300 + ((i * 263) % 1400) + Math.cos((f + i * 30) / 60) * 40,
						width: 200 + ((i * 53) % 200),
						height: 200 + ((i * 53) % 200),
						borderRadius: '50%',
						background: i % 2 ? '#ff7a2e' : '#b46cff',
						opacity: 0.16,
						filter: 'blur(40px)',
					}}
				/>
			))}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,.5) 100%)'}} />
		</AbsoluteFill>
	);
};

const Personne: React.FC = () => {
	const f = useCurrentFrame();
	const {s, tx, ty} = usePlacement();
	const v = ((vol[f - 1] ?? 0) + (vol[f] ?? 0) + (vol[f + 1] ?? 0)) / 3;
	const bouche = 4 + v * 34;
	const cligne = [38, 112, 171, 260, 390, 520, 655, 790, 905, 1040, 1180, 1300, 1440].some((b) => f >= b && f < b + 5);
	const tete = Math.sin(f / 18) * 2.5 + v * 3;
	const hoche = Math.sin(f / 7) * v * 5;
	const respire = Math.sin(f / 40) * 4;
	return (
		<AbsoluteFill style={{transform: `translate(${tx}px, ${ty}px) scale(${s})`, transformOrigin: `${HEAD_X}px ${ORIG_Y}px`}}>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{overflow: 'visible'}}>
				<defs>
					<radialGradient id="peau" cx="45%" cy="35%" r="70%">
						<stop offset="0%" stopColor="#f7cfae" />
						<stop offset="65%" stopColor="#e2a780" />
						<stop offset="100%" stopColor="#c0805c" />
					</radialGradient>
					<linearGradient id="sweat" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stopColor="#4a4f5c" />
						<stop offset="100%" stopColor="#1b1d23" />
					</linearGradient>
					<radialGradient id="chev" cx="45%" cy="30%" r="75%">
						<stop offset="0%" stopColor="#3d2a1f" />
						<stop offset="100%" stopColor="#140c08" />
					</radialGradient>
					<filter id="ombre"><feDropShadow dx="0" dy="14" stdDeviation="18" floodOpacity=".4" /></filter>
				</defs>
				<g transform={`translate(0 ${respire})`} filter="url(#ombre)">
					<path d="M150 2600 L150 1920 C160 1480 300 1300 540 1290 C780 1300 920 1480 930 1920 L930 2600 Z" fill="url(#sweat)" />
					<path d="M360 1320 C380 1220 700 1220 720 1320 C680 1380 400 1380 360 1320 Z" fill="#30333c" />
					<path d="M470 1170 L610 1170 L620 1300 C590 1335 490 1335 460 1300 Z" fill="#cf9069" />
					<path d="M460 1290 C500 1335 580 1335 620 1290" stroke="#b5764f" strokeWidth="6" fill="none" />
					<line x1="500" y1="1345" x2="492" y2="1500" stroke="#e9e9e9" strokeWidth="9" strokeLinecap="round" />
					<line x1="580" y1="1345" x2="588" y2="1500" stroke="#e9e9e9" strokeWidth="9" strokeLinecap="round" />
				</g>
				<g transform={`rotate(${tete} 540 1180) translate(0 ${hoche})`}>
					<ellipse cx="350" cy="975" rx="36" ry="52" fill="#dc9b74" />
					<ellipse cx="730" cy="975" rx="36" ry="52" fill="#dc9b74" />
					<path d="M345 900 C345 720 735 720 735 900 C735 1050 650 1180 540 1185 C430 1180 345 1050 345 900 Z" fill="url(#peau)" filter="url(#ombre)" />
					<ellipse cx="430" cy="1035" rx="38" ry="22" fill="#ec8f86" opacity=".35" />
					<ellipse cx="650" cy="1035" rx="38" ry="22" fill="#ec8f86" opacity=".35" />
					<path d="M330 900 C300 700 420 610 540 615 C680 610 790 700 750 905 C730 820 690 780 650 770 C600 800 480 800 420 770 C380 790 350 840 330 900 Z" fill="url(#chev)" />
					{[...Array(9)].map((_, i) => (
						<circle key={i} cx={390 + i * 38} cy={690 + Math.sin(i * 1.7) * 18} r={48} fill="url(#chev)" />
					))}
					<path d={`M420 ${880 - v * 10} Q465 ${862 - v * 12} 505 ${876 - v * 8}`} stroke="#2a1a12" strokeWidth="14" fill="none" strokeLinecap="round" />
					<path d={`M575 ${876 - v * 8} Q615 ${862 - v * 12} 660 ${880 - v * 10}`} stroke="#2a1a12" strokeWidth="14" fill="none" strokeLinecap="round" />
					{[465, 615].map((x) => (
						<g key={x}>
							<ellipse cx={x} cy="935" rx="30" ry={cligne ? 3 : 24} fill="#fff" />
							{!cligne && <circle cx={x + 3} cy="937" r="15" fill="#3b2416" />}
							{!cligne && <circle cx={x + 8} cy="931" r="5" fill="#fff" />}
						</g>
					))}
					<path d="M540 960 Q556 1015 530 1025" stroke="#b87250" strokeWidth="8" fill="none" strokeLinecap="round" />
					<ellipse cx="540" cy="1085" rx={42 - v * 8} ry={bouche / 2 + 3} fill="#5a1f1f" />
					<ellipse cx="540" cy={1085 + bouche / 4} rx={22} ry={Math.max(2, bouche / 5)} fill="#d9606a" />
					<ellipse cx="540" cy={1085 - bouche / 2 + 3} rx={32 - v * 6} ry="5" fill="#fff" opacity={v > 0.2 ? 0.9 : 0} />
				</g>
			</svg>
		</AbsoluteFill>
	);
};

const Telephone: React.FC = () => {
	const f = useCurrentFrame();
	const g = f + PHONE_IN;
	const s = spring({frame: f, fps: FPS, config: {damping: 13, mass: 0.9}});
	const ry = interpolate(s, [0, 1], [-80, -16]) + Math.sin(f / 25) * 4;
	const rx = 8 + Math.cos(f / 30) * 3;
	const tx = interpolate(s, [0, 1], [700, 0]);
	let z = 0;
	ZOOMS.forEach(([a, b]) => {
		z += spring({frame: g - a, fps: FPS, config: {damping: 16}}) - spring({frame: g - b, fps: FPS, config: {damping: 16}});
	});
	let punch = 0;
	COUPES.forEach((c) => {
		if (g >= c) punch += Math.exp(-(g - c) / 5) * 0.06;
	});
	const scale = 0.66 * (1 + z * 0.35 + punch);
	return (
		<AbsoluteFill style={{perspective: 1800, left: 520, width: 560, alignItems: 'center', justifyContent: 'center', top: 60}}>
			<div
				style={{
					width: 640,
					height: 1300,
					flexShrink: 0,
					transformStyle: 'preserve-3d',
					transform: `translateX(${tx}px) rotateY(${ry * (1 - z * 0.7)}deg) rotateX(${rx * (1 - z)}deg) scale(${scale})`,
				}}
			>
				{[...Array(10)].map((_, i) => (
					<div key={i} style={{position: 'absolute', inset: 0, borderRadius: 90, background: i === 9 ? '#4a4d55' : '#1d1f24', transform: `translateZ(${-i * 3}px)`}} />
				))}
				<div style={{position: 'absolute', inset: 0, borderRadius: 90, background: 'linear-gradient(135deg,#6b6f78,#22242a 40%,#55585f)', padding: 18, boxShadow: '0 60px 120px rgba(0,0,0,.6)'}}>
					<div style={{width: '100%', height: '100%', borderRadius: 74, overflow: 'hidden', background: '#000', position: 'relative'}}>
						<OffthreadVideo src={staticFile(ECRAN)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
						<div style={{position: 'absolute', inset: 0, background: `linear-gradient(${110 + ry}deg, rgba(255,255,255,.16), transparent 40%)`}} />
						<div style={{position: 'absolute', top: 18, left: '50%', transform: 'translateX(-50%)', width: 190, height: 52, borderRadius: 30, background: '#000'}} />
					</div>
				</div>
			</div>
		</AbsoluteFill>
	);
};

const morceaux = (() => {
	const out: {t: number; texte: string}[] = [];
	let cur: typeof mots = [];
	const push = () => {
		if (cur.length) out.push({t: cur[0].t, texte: cur.map((m) => m.m).join(' ')});
		cur = [];
	};
	mots.forEach((m, i) => {
		const len = cur.map((x) => x.m).join(' ').length + m.m.length + 1;
		if (cur.length && (cur.length >= 3 || len > 16 || cur[0].s !== m.s)) push();
		cur.push(m);
		if (i === mots.length - 1) push();
	});
	return out;
})();

const SousTitres: React.FC = () => {
	const f = useCurrentFrame();
	const t = f / FPS;
	const {chinY, headX, p} = usePlacement();
	let cur = -1;
	morceaux.forEach((m, i) => {
		if (m.t <= t) cur = i;
	});
	if (cur < 0) return null;
	const largeur = interpolate(p, [0, 1], [900, 560]);
	return (
		<div
			style={{
				position: 'absolute',
				top: chinY + 30,
				left: Math.max(headX, (morceaux[cur].texte.length * 36) / 2 + 30) - largeur / 2,
				width: largeur,
				display: 'flex',
				justifyContent: 'center',
				textAlign: 'center',
				fontFamily: 'Poppins',
				fontWeight: 700,
				fontSize: 64,
				lineHeight: 1.2,
				whiteSpace: 'nowrap',
				color: '#fff',
				textShadow: '0 3px 8px rgba(0,0,0,.9), 0 0 3px rgba(0,0,0,.9)',
			}}
		>
			{morceaux[cur].texte}
		</div>
	);
};

/* Titre d'accroche : DejaVu Sans Bold 70 px, blanc, contour noir 7 px, lignes centrées à y = 370 et 465.
   Visible de 0 à 6 s seulement. */
const TITRE_FIN = 6 * FPS;
const ligneTitre = (texte: string, y: number) => (
	<div
		style={{
			position: 'absolute',
			left: 0,
			width: 1080,
			top: y,
			transform: 'translateY(-50%)',
			textAlign: 'center',
			fontFamily: 'DejaVuBold',
			fontWeight: 700,
			fontSize: 70,
			lineHeight: 1,
			color: '#fff',
			WebkitTextStroke: '14px #000',
			paintOrder: 'stroke fill',
			whiteSpace: 'nowrap',
		}}
	>
		{texte}
	</div>
);
const Titre: React.FC = () => {
	const f = useCurrentFrame();
	if (f >= TITRE_FIN) return null;
	return (
		<AbsoluteFill>
			{ligneTitre("POV : j'ai pris +5CM en", 370)}
			{ligneTitre('1 MOIS et DEMI !!!', 465)}
		</AbsoluteFill>
	);
};

const usePoppins = () => {
	const [h] = useState(() => delayRender('Poppins'));
	useEffect(() => {
		const f = new FontFace('Poppins', `url(${staticFile('fonts/poppins-latin-700-normal.woff2')})`, {weight: '700'});
		const d = new FontFace('DejaVuBold', `url(${staticFile('fonts/DejaVuSans-Bold.ttf')})`, {weight: '700'});
		Promise.all([f.load(), d.load()])
			.then((ls) => {
				ls.forEach((l) => document.fonts.add(l));
				continueRender(h);
			})
			.catch(cancelRender);
	}, [h]);
};

export const Demo3D: React.FC = () => {
	usePoppins();
	return (
		<AbsoluteFill>
			<Fond />
			<Personne />
			<Sequence from={PHONE_IN}>
				<Telephone />
			</Sequence>
			<Titre />
			<SousTitres />
			<Audio src={staticFile(VOIX)} />
			{!data.sfxIntegres && (
				<Sequence from={PHONE_IN - 4}>
					<Audio src={staticFile('sfx/whoosh.wav')} volume={0.22} />
				</Sequence>
			)}
			{data.musique ? <Audio src={staticFile('sfx/music.wav')} volume={data.musique} loop /> : null}
			{Object.entries((data.sons ?? {}) as Record<string, number[]>).flatMap(([nom, ts]) =>
				ts.map((t) => (
					<Sequence key={nom + t} from={Math.max(0, Math.round(t * FPS) - 2)}>
						<Audio src={staticFile(`sfx/${nom}.wav`)} volume={nom === 'sparkle' ? 0.25 : 0.3} />
					</Sequence>
				)),
			)}
			{!data.sfxIntegres && COUPES.map((c) => (
				<Sequence key={c} from={c - 4}>
					<Audio src={staticFile('sfx/whoosh.wav')} volume={0.18} />
				</Sequence>
			))}
		</AbsoluteFill>
	);
};
