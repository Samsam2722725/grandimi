import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, OffthreadVideo, spring, staticFile, useCurrentFrame} from 'remotion';
import d from '../../public/demo3d/v7.json';

/**
 * Témoignage v7 : découpage, textes et effets selon la fiche de l'utilisateur.
 * Séquences « perso » : personnage en grand, centré. Séquences « tel » : personnage petit à gauche,
 * téléphone 440x896 à x=590, y=370.
 */
const FPS = 30;
export const DUREE_V7 = d.frames as number;
const vol = d.vol as number[];
const MOTS = d.mots as {t: number; m: string; o: boolean}[];
const BUMPS = (d.bumps as number[]).map((t) => Math.round(t * FPS));
const SEQ = (d.seq as [number, string][]).map(([t, k]) => ({f: Math.round(t * FPS), k}));
const FIN_INTRO_TITRE = 6 * FPS;
const DEBUT_CONCLU = SEQ[SEQ.length - 1].f;
const ORANGE = 'rgb(255,140,40)';
const POLICE = 'DejaVuBold';

const seqA = (f: number) => {
	let s = SEQ[0];
	SEQ.forEach((x) => {
		if (x.f <= f) s = x;
	});
	return s;
};

const usePolices = () => {
	const [h] = useState(() => delayRender('polices'));
	useEffect(() => {
		const p = new FontFace(POLICE, `url(${staticFile('fonts/DejaVuSans-Bold.ttf')})`, {weight: '700'});
		p.load()
			.then((l) => {
				document.fonts.add(l);
				continueRender(h);
			})
			.catch(cancelRender);
	}, [h]);
};

const contour = (px: number): React.CSSProperties => ({WebkitTextStroke: `${px * 2}px #000`, paintOrder: 'stroke fill'});

const Fond: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg,#120a24 0%,#3a1b55 45%,#a3463a 85%,#e07a3c 100%)'}}>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,.5) 100%)'}} />
		</AbsoluteFill>
	);
};

/* Règle graduée sur les deux bords, étiquettes blanches à 43 %, taille 34, défilement lent vers le haut. */
const Regles: React.FC = () => {
	const f = useCurrentFrame();
	const PAS = 120;
	const decal = (f * 0.8) % PAS;
	const base = Math.floor((f * 0.8) / PAS);
	const lignes = [...Array(20)].map((_, i) => i);
	return (
		<AbsoluteFill>
			{[0, 1].map((cote) =>
				lignes.map((i) => {
					const y = i * PAS - decal;
					const val = 200 - (i + base) * 5;
					return (
						<React.Fragment key={`${cote}-${i}`}>
							{[0, 1, 2, 3].map((j) => (
								<div
									key={j}
									style={{
										position: 'absolute',
										top: y + j * (PAS / 4),
										[cote ? 'right' : 'left']: 0,
										width: j === 0 ? 46 : 24,
										height: 3,
										background: 'rgba(255,255,255,.43)',
									}}
								/>
							))}
							<div
								style={{
									position: 'absolute',
									top: y - 20,
									[cote ? 'right' : 'left']: 56,
									fontFamily: POLICE,
									fontSize: 34,
									color: 'rgba(255,255,255,.43)',
								}}
							>
								{val}
							</div>
						</React.Fragment>
					);
				}),
			)}
		</AbsoluteFill>
	);
};

const Personne: React.FC = () => {
	const f = useCurrentFrame();
	const s0 = seqA(f);
	const p = s0.k === 'tel' ? spring({frame: f - s0.f, fps: FPS, config: {damping: 20, stiffness: 300}}) : 1 - spring({frame: f - s0.f, fps: FPS, config: {damping: 20, stiffness: 300}});
	const petit = s0.f === 0 ? 0 : p;
	let bump = 0;
	BUMPS.forEach((b) => {
		if (f >= b) bump += Math.exp(-(f - b) / 4) * 0.06;
	});
	const sc = (1 - 0.22 * petit) * (1 + bump);
	const tx = -255 * petit;
	const ty = 40 * petit;
	const v = ((vol[f - 1] ?? 0) + (vol[f] ?? 0) + (vol[f + 1] ?? 0)) / 3;
	const bouche = 4 + v * 34;
	const cligne = f % 96 >= 90;
	const tete = Math.sin(f / 18) * 2.5 + v * 3;
	const hoche = Math.sin(f / 7) * v * 5;
	return (
		<AbsoluteFill style={{transform: `translate(${tx}px, ${ty}px) scale(${sc})`, transformOrigin: '540px 1000px'}}>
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
				<g filter="url(#ombre)">
					<path d="M150 2600 L150 1920 C160 1480 300 1300 540 1290 C780 1300 920 1480 930 1920 L930 2600 Z" fill="url(#sweat)" />
					<path d="M360 1320 C380 1220 700 1220 720 1320 C680 1380 400 1380 360 1320 Z" fill="#30333c" />
					<path d="M470 1170 L610 1170 L620 1300 C590 1335 490 1335 460 1300 Z" fill="#cf9069" />
					<line x1="500" y1="1345" x2="492" y2="1500" stroke="#e9e9e9" strokeWidth="9" strokeLinecap="round" />
					<line x1="580" y1="1345" x2="588" y2="1500" stroke="#e9e9e9" strokeWidth="9" strokeLinecap="round" />
				</g>
				<g transform={`rotate(${tete} 540 1180) translate(0 ${hoche})`}>
					{/* masse de cheveux derrière la tête : plus de trou entre la frange et le front */}
					<ellipse cx="540" cy="820" rx="215" ry="215" fill="url(#chev)" />
					<ellipse cx="350" cy="975" rx="36" ry="52" fill="#dc9b74" />
					<ellipse cx="730" cy="975" rx="36" ry="52" fill="#dc9b74" />
					<path d="M345 900 C345 720 735 720 735 900 C735 1050 650 1180 540 1185 C430 1180 345 1050 345 900 Z" fill="url(#peau)" />
					<ellipse cx="430" cy="1035" rx="38" ry="22" fill="#ec8f86" opacity=".35" />
					<ellipse cx="650" cy="1035" rx="38" ry="22" fill="#ec8f86" opacity=".35" />
					{/* frange : une seule forme pleine qui couvre le haut du front */}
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

/* Téléphone 440x896, coins arrondis, à x=590, y=370 ; visible pendant les séquences « tel ». */
const Telephone: React.FC = () => {
	const f = useCurrentFrame();
	const visible = seqA(f).k === 'tel';
	return (
		<div style={{position: 'absolute', left: 590, top: 370, width: 440, height: 896, borderRadius: 56, background: '#1d1f24', padding: 10, boxShadow: '0 40px 90px rgba(0,0,0,.6)', opacity: visible ? 1 : 0}}>
			<div style={{width: '100%', height: '100%', borderRadius: 48, overflow: 'hidden', background: '#000'}}>
				<OffthreadVideo src={staticFile('demo3d/ecran_v7.mp4')} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
			</div>
		</div>
	);
};

/* Titre : 0-6 s et dernière séquence. Passe en orange 0,5 s sur chaque pop pendant qu'il est visible. */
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

/* Sous-titre : un mot à la fois, centré x=540, y≈1400, taille 92 réduite de 6 en 6 sous 900 px. */
const SousTitre: React.FC = () => {
	const f = useCurrentFrame();
	const t = f / FPS;
	let cur = -1;
	MOTS.forEach((m, i) => {
		if (m.t <= t) cur = i;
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
	return (
		<div style={{position: 'absolute', left: 290, top: 1470, width: 500, height: 90, borderRadius: 45, background: 'rgb(255,122,26)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: POLICE, fontSize: 52, color: '#000'}}>
			grandimi.com
		</div>
	);
};

export const Temoignage: React.FC = () => {
	usePolices();
	return (
		<AbsoluteFill>
			<Fond />
			<Regles />
			<Personne />
			<Telephone />
			<Titre />
			<SousTitre />
			<Pill />
			<Audio src={staticFile('demo3d/audio_v7.m4a')} />
		</AbsoluteFill>
	);
};
