// « Pov : j'ai pris +5 cm » : même edit que « Témoignage-5cm v7 » (personnage qui parle, règles qui
// défilent, téléphone avec l'enregistrement d'écran Grandimi, titre POV, sous-titre un mot à la fois).
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import {makeTiming, Timeline} from '../timing';
import tl from './timeline.json';

const FPS = 30;
const T = makeTiming(tl as Timeline);
export const POV_FRAMES = (tl as Timeline).totalFrames + 6;
const ORANGE = 'rgb(255,140,40)';
const POLICE = 'DejaVuBold';
const F = (id: string) => T.line(id).from;
const W = (id: string, w: string) => T.wordAt(id, w);

/* Séquences : personnage en grand (perso) ou petit à gauche avec le téléphone (tel). */
const SEQ: {f: number; k: 'perso' | 'tel'}[] = [
	{f: 0, k: 'perso'},
	{f: F('site') - 3, k: 'tel'},
	{f: F('trois') - 3, k: 'perso'},
];
const DEBUT_CONCLU = F('fin') - 3;
const FIN_INTRO_TITRE = F('age');

/* Contenu du téléphone : écran Google tapé, puis extraits de l'enregistrement d'écran (secondes). */
const ECRANS: {f: number; src?: number}[] = [
	{f: F('site') - 3},
	{f: W('site', 'Grandimi') + 6, src: 12},
	{f: W('suivi', 'routine'), src: 38},
	{f: W('suivi', 'séance'), src: 32},
	{f: W('suivi', 'totale'), src: 34},
	{f: F('grandi'), src: 47},
];

const CLES = ['5', 'cm', '19', '13', 'grandimi', 'routine', 'séance', 'posture', 'totale', 'grandi', 'trois', 'vite', 'méthodes', 'grandir'];
const norm = (x: string) => x.toLowerCase().replace(/[^a-zà-ÿ0-9']/g, '');
const MOTS = T.lines.flatMap((l) =>
	l.words.flatMap((w) =>
		// « 5 cm », « 19 ans », « 13 ans » s'affichent en un seul mot à l'écran : on les sépare pour le mot à mot
		w.w.split(' ').map((m, i) => ({f: w.f + i * 5, m, o: CLES.includes(norm(m))})),
	),
);
const BUMPS = MOTS.filter((m) => m.o && norm(m.m) !== 'cm').map((m) => m.f);
const fin = (tl as Timeline).lines.map((l) => l.from + l.duration);

const seqA = (f: number) => {
	let s = SEQ[0];
	SEQ.forEach((x) => {
		if (x.f <= f) s = x;
	});
	return s;
};

const usePolice = () => {
	const [h] = useState(() => delayRender('police'));
	useEffect(() => {
		new FontFace(POLICE, `url(${staticFile('fonts/DejaVuSans-Bold.ttf')})`, {weight: '700'})
			.load()
			.then((l) => {
				document.fonts.add(l);
				continueRender(h);
			})
			.catch(cancelRender);
	}, [h]);
};

const contour = (px: number): React.CSSProperties => ({WebkitTextStroke: `${px * 2}px #000`, paintOrder: 'stroke fill'});

const Fond: React.FC = () => (
	<AbsoluteFill style={{background: 'linear-gradient(180deg,#141a3a 0%,#173c5c 45%,#1f6f78 85%,#2a8f8a 100%)'}}>
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,.5) 100%)'}} />
	</AbsoluteFill>
);

const Regles: React.FC = () => {
	const f = useCurrentFrame();
	const PAS = 120;
	const decal = (f * 0.8) % PAS;
	const base = Math.floor((f * 0.8) / PAS);
	return (
		<AbsoluteFill>
			{[0, 1].map((cote) =>
				[...Array(20)].map((_, i) => {
					const y = i * PAS - decal;
					return (
						<React.Fragment key={`${cote}-${i}`}>
							{[0, 1, 2, 3].map((j) => (
								<div key={j} style={{position: 'absolute', top: y + j * (PAS / 4), [cote ? 'right' : 'left']: 0, width: j === 0 ? 46 : 24, height: 3, background: 'rgba(255,255,255,.43)'}} />
							))}
							<div style={{position: 'absolute', top: y - 20, [cote ? 'right' : 'left']: 56, fontFamily: POLICE, fontSize: 34, color: 'rgba(255,255,255,.43)'}}>
								{200 - (i + base) * 5}
							</div>
						</React.Fragment>
					);
				}),
			)}
		</AbsoluteFill>
	);
};

/** Volume de la voix image par image (synthèse : on approxime par les mots prononcés). */
const parle = (f: number) => {
	const l = (tl as Timeline).lines.find((x, i) => f >= x.from && f < fin[i]);
	if (!l) return 0;
	return 0.45 + 0.4 * Math.abs(Math.sin(f * 0.9)) * Math.abs(Math.sin(f * 0.37 + 1));
};

const Personne: React.FC = () => {
	const f = useCurrentFrame();
	const s0 = seqA(f);
	const sp = spring({frame: f - s0.f, fps: FPS, config: {damping: 20, stiffness: 300}});
	const p = s0.f === 0 ? 0 : s0.k === 'tel' ? sp : 1 - sp;
	let bump = 0;
	BUMPS.forEach((b) => {
		if (f >= b) bump += Math.exp(-(f - b) / 4) * 0.06;
	});
	const sc = (1 - 0.22 * p) * (1 + bump);
	const v = (parle(f - 1) + parle(f) + parle(f + 1)) / 3;
	const bouche = 4 + v * 34;
	const cligne = f % 96 >= 90;
	const tete = Math.sin(f / 18) * 2.5 + v * 3;
	const hoche = Math.sin(f / 7) * v * 5;
	return (
		<AbsoluteFill style={{transform: `translate(${-255 * p}px, ${40 * p}px) scale(${sc})`, transformOrigin: '540px 1000px'}}>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{overflow: 'visible'}}>
				<defs>
					<radialGradient id="peau" cx="45%" cy="35%" r="70%">
						<stop offset="0%" stopColor="#f7cfae" />
						<stop offset="65%" stopColor="#e2a780" />
						<stop offset="100%" stopColor="#c0805c" />
					</radialGradient>
					<linearGradient id="sweat" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stopColor="#8a93a6" />
						<stop offset="100%" stopColor="#3b4252" />
					</linearGradient>
					<radialGradient id="chev" cx="45%" cy="30%" r="75%">
						<stop offset="0%" stopColor="#3d2a1f" />
						<stop offset="100%" stopColor="#140c08" />
					</radialGradient>
					<filter id="ombre"><feDropShadow dx="0" dy="14" stdDeviation="18" floodOpacity=".4" /></filter>
				</defs>
				<g filter="url(#ombre)">
					<path d="M150 2600 L150 1920 C160 1480 300 1300 540 1290 C780 1300 920 1480 930 1920 L930 2600 Z" fill="url(#sweat)" />
					<path d="M360 1320 C380 1220 700 1220 720 1320 C680 1380 400 1380 360 1320 Z" fill="#5d6577" />
					<path d="M470 1170 L610 1170 L620 1300 C590 1335 490 1335 460 1300 Z" fill="#cf9069" />
				</g>
				<g transform={`rotate(${tete} 540 1180) translate(0 ${hoche})`}>
					<ellipse cx="540" cy="820" rx="215" ry="215" fill="url(#chev)" />
					<ellipse cx="350" cy="975" rx="36" ry="52" fill="#dc9b74" />
					<ellipse cx="730" cy="975" rx="36" ry="52" fill="#dc9b74" />
					<path d="M345 900 C345 720 735 720 735 900 C735 1050 650 1180 540 1185 C430 1180 345 1050 345 900 Z" fill="url(#peau)" />
					<ellipse cx="430" cy="1035" rx="38" ry="22" fill="#ec8f86" opacity=".35" />
					<ellipse cx="650" cy="1035" rx="38" ry="22" fill="#ec8f86" opacity=".35" />
					<path d="M335 880 C320 700 430 620 540 620 C660 620 770 700 745 880 C720 800 680 770 620 765 C580 790 500 790 455 765 C400 770 355 810 335 880 Z" fill="url(#chev)" />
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

/* Écran Google « grandimi » tapé lettre par lettre puis résultat grandimi.com. */
const Google: React.FC = () => {
	const f = useCurrentFrame();
	const mot = 'grandimi';
	const n = Math.max(0, Math.min(mot.length, Math.floor((f - 6) / 2)));
	const res = spring({frame: f - 24, fps: FPS, config: {damping: 14}});
	const tap = f >= W('site', 'Grandimi') - (F('site') - 3);
	return (
		<AbsoluteFill style={{background: '#1f1f1f', padding: '70px 22px', fontFamily: 'Arial, sans-serif', color: '#e8eaed'}}>
			<div style={{display: 'flex', alignItems: 'center', background: '#303134', borderRadius: 40, padding: '18px 22px', fontSize: 30}}>
				<span style={{color: '#4285f4', fontWeight: 700, marginRight: 16}}>G</span>
				<span>{mot.slice(0, n)}</span>
				<span style={{opacity: n < mot.length && f % 16 < 8 ? 1 : 0}}>|</span>
				<span style={{marginLeft: 'auto', color: '#9aa0a6'}}>✕</span>
			</div>
			<div style={{display: 'flex', gap: 20, fontSize: 20, color: '#9aa0a6', margin: '22px 8px'}}>
				<span>Mode IA</span>
				<span style={{color: '#e8eaed', borderBottom: '3px solid #e8eaed'}}>Tous</span>
				<span>Images</span>
				<span>Vidéos</span>
			</div>
			<div style={{opacity: res, transform: `translateY(${(1 - res) * 20}px)`, padding: 16, borderRadius: 18, background: tap ? '#2a2b2e' : 'transparent', outline: tap ? '4px solid rgb(255,122,26)' : 'none'}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 12}}>
					<div style={{width: 40, height: 40, borderRadius: 20, background: 'rgb(255,122,26)', color: '#fff', fontWeight: 900, fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>g</div>
					<div>
						<div style={{fontSize: 22}}>grandimi.com</div>
						<div style={{fontSize: 16, color: '#9aa0a6'}}>https://grandimi.com</div>
					</div>
				</div>
				<div style={{fontSize: 34, color: '#8ab4f8', margin: '12px 0 8px'}}>Grandimi</div>
				<div style={{fontSize: 20, color: '#bdc1c6', lineHeight: 1.35}}>Estime ta taille adulte et reçois une routine adaptée pour atteindre ton plein potentiel.</div>
			</div>
		</AbsoluteFill>
	);
};

const Telephone: React.FC = () => {
	const f = useCurrentFrame();
	const s0 = seqA(f);
	if (s0.k !== 'tel') return null;
	const e = spring({frame: f - s0.f, fps: FPS, config: {damping: 16, stiffness: 220}});
	return (
		<div style={{position: 'absolute', left: 590, top: 370, width: 440, height: 896, borderRadius: 56, background: '#1d1f24', padding: 10, boxShadow: '0 40px 90px rgba(0,0,0,.6)', transform: `translateX(${(1 - e) * 600}px)`}}>
			<div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 48, overflow: 'hidden', background: '#000'}}>
				{ECRANS.map((x, i) => {
					const to = i + 1 < ECRANS.length ? ECRANS[i + 1].f : POV_FRAMES;
					return (
						<Sequence key={i} from={x.f} durationInFrames={to - x.f} layout="none">
							<AbsoluteFill>
								{x.src === undefined ? <Google /> : <OffthreadVideo src={staticFile('pov5cm/ecran_v7.mp4')} startFrom={x.src * FPS} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />}
							</AbsoluteFill>
						</Sequence>
					);
				})}
			</div>
		</div>
	);
};

const Titre: React.FC = () => {
	const f = useCurrentFrame();
	if (!(f < FIN_INTRO_TITRE || f >= DEBUT_CONCLU)) return null;
	const flash = BUMPS.some((b) => f >= b && f < b + 15);
	const ligne = (texte: string, y: number) => (
		<div style={{position: 'absolute', left: 0, width: 1080, top: y, transform: 'translateY(-50%)', textAlign: 'center', fontFamily: POLICE, fontSize: 70, lineHeight: 1, color: flash ? ORANGE : '#fff', whiteSpace: 'nowrap', ...contour(7)}}>
			{texte}
		</div>
	);
	return (
		<AbsoluteFill>
			{ligne("POV : j'ai pris +5CM en", 370)}
			{ligne('1 MOIS et DEMI !!!', 465)}
		</AbsoluteFill>
	);
};

let ctx: CanvasRenderingContext2D | null = null;
const largeur = (txt: string, taille: number) => {
	if (!ctx) ctx = document.createElement('canvas').getContext('2d');
	ctx!.font = `700 ${taille}px ${POLICE}`;
	return ctx!.measureText(txt).width + 14;
};

const SousTitre: React.FC = () => {
	const f = useCurrentFrame();
	let cur = -1;
	MOTS.forEach((m, i) => {
		if (m.f <= f) cur = i;
	});
	if (cur < 0) return null;
	const m = MOTS[cur];
	let taille = 92;
	while (taille > 30 && largeur(m.m, taille) > 900) taille -= 6;
	return (
		<div style={{position: 'absolute', left: 0, width: 1080, top: 1400, transform: 'translateY(-50%)', textAlign: 'center', fontFamily: POLICE, fontSize: taille, lineHeight: 1, color: m.o ? ORANGE : '#fff', whiteSpace: 'nowrap', ...contour(7)}}>
			{m.m}
		</div>
	);
};

const Pill: React.FC = () => {
	const f = useCurrentFrame();
	if (f < DEBUT_CONCLU) return null;
	const s = spring({frame: f - DEBUT_CONCLU, fps: FPS, config: {damping: 12}});
	return (
		<div style={{position: 'absolute', left: 290, top: 1470, width: 500, height: 90, borderRadius: 45, background: 'rgb(255,122,26)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: POLICE, fontSize: 52, color: '#000', transform: `scale(${s})`}}>
			grandimi.com
		</div>
	);
};

export const Pov5cm: React.FC = () => {
	usePolice();
	const total = POV_FRAMES;
	return (
		<AbsoluteFill>
			<Fond />
			<Regles />
			<Personne />
			<Telephone />
			<Titre />
			<SousTitre />
			<Pill />
			<Audio src={staticFile('sfx/music.wav')} volume={(f) => interpolate(f, [0, 10, total - 20, total], [0, 0.06, 0.06, 0], {extrapolateRight: 'clamp'})} />
			{T.lines.map((l) => (
				<Sequence key={l.id} from={l.from} durationInFrames={l.duration + 10} layout="none">
					<Audio src={staticFile(`pov5cm/voice/${l.id}.wav`)} />
				</Sequence>
			))}
			{SEQ.slice(1).map((s) => (
				<Sequence key={s.f} from={s.f - 4} durationInFrames={30} layout="none">
					<Audio src={staticFile('sfx/whoosh.wav')} volume={0.12} />
				</Sequence>
			))}
			{BUMPS.map((b) => (
				<Sequence key={b} from={b} durationInFrames={20} layout="none">
					<Audio src={staticFile('sfx/pop.wav')} volume={0.18} />
				</Sequence>
			))}
		</AbsoluteFill>
	);
};
