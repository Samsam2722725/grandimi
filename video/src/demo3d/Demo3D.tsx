import React, {useEffect, useState} from 'react';
import {cancelRender, continueRender, delayRender, AbsoluteFill, Audio, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import data51 from '../../public/demo3d/data.json';
import data30 from '../../public/demo3d/data30.json';
import {getInputProps} from 'remotion';
const data: any = getInputProps().version === '30' ? data30 : data51;
const VOIX = data.voix ?? 'demo3d/voix.wav';
const ECRAN = data.ecran ?? 'demo3d/ecran.mp4';

/** Test de style : personne animée qui parle (0-6,8 s) puis téléphone 3D (questionnaire Grandimi). */
const FPS = 30;
const PHONE_IN = Math.round((data as any).phoneIn * FPS);
const ZOOMS = ((data as any).zooms as number[][]).map(([a, b]) => [Math.round(a * FPS), Math.round(b * FPS)]);
const COUPES = ((data as any).coupes as number[]).map((c) => Math.round(c * FPS));
export const DUREE = (data as any).frames as number;
const vol = data.vol as number[];
const mots = data.mots as {t: number; m: string}[];

const Fond: React.FC = () => {
	const f = useCurrentFrame();
	const bulles = [...Array(9)].map((_, i) => ({
		x: (i * 137) % 1080,
		y: 300 + ((i * 263) % 1400),
		r: 60 + ((i * 53) % 120),
		c: i % 2 ? '#ff7a2e' : '#b46cff',
	}));
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg,#120a24 0%,#3a1b55 45%,#a3463a 85%,#e07a3c 100%)'}}>
			{bulles.map((b, i) => (
				<div
					key={i}
					style={{
						position: 'absolute',
						left: b.x + Math.sin((f + i * 40) / 50) * 30,
						top: b.y + Math.cos((f + i * 30) / 60) * 40,
						width: b.r * 2,
						height: b.r * 2,
						borderRadius: '50%',
						background: b.c,
						opacity: 0.18,
						filter: 'blur(40px)',
					}}
				/>
			))}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,.55) 100%)'}} />
		</AbsoluteFill>
	);
};

/** Ado en style cartoon 3D : ombrages en dégradés, bouche pilotée par le volume de la voix. */
const Personne: React.FC = () => {
	const f = useCurrentFrame();
	const v = vol[f] ?? 0;
	const vLisse = ((vol[f - 1] ?? 0) + v + (vol[f + 1] ?? 0)) / 3;
	const bouche = 6 + vLisse * 46;
	const cligne = [38, 112, 171].some((b) => f >= b && f < b + 5);
	const tete = Math.sin(f / 18) * 3 + vLisse * 4;
	const hoche = Math.sin(f / 7) * vLisse * 6;
	const entree = spring({frame: f, fps: FPS, config: {damping: 14}});
	const zoom = interpolate(f, [0, PHONE_IN], [1.0, 1.12]);
	return (
		<AbsoluteFill style={{transform: `scale(${zoom * (0.9 + entree * 0.1)})`, transformOrigin: '50% 45%'}}>
			<svg viewBox="0 0 1080 1920" width={1080} height={1920}>
				<defs>
					<radialGradient id="peau" cx="45%" cy="38%" r="65%">
						<stop offset="0%" stopColor="#f6c9a4" />
						<stop offset="70%" stopColor="#d99a72" />
						<stop offset="100%" stopColor="#b5734f" />
					</radialGradient>
					<linearGradient id="sweat" x1="0" y1="0" x2="1" y2="1">
						<stop offset="0%" stopColor="#3b3f4a" />
						<stop offset="100%" stopColor="#15171c" />
					</linearGradient>
					<radialGradient id="chev" cx="40%" cy="30%" r="70%">
						<stop offset="0%" stopColor="#4a3326" />
						<stop offset="100%" stopColor="#1a100b" />
					</radialGradient>
					<filter id="ombre"><feDropShadow dx="0" dy="18" stdDeviation="22" floodOpacity=".45" /></filter>
				</defs>
				{/* buste */}
				<g filter="url(#ombre)">
					<path d="M170 1920 C190 1520 330 1380 540 1370 C750 1380 890 1520 910 1920 Z" fill="url(#sweat)" />
					<path d="M380 1390 C420 1300 660 1300 700 1390 C650 1450 430 1450 380 1390 Z" fill="#2a2d35" />
					<line x1="490" y1="1430" x2="480" y2="1580" stroke="#ddd" strokeWidth="9" strokeLinecap="round" />
					<line x1="590" y1="1430" x2="600" y2="1580" stroke="#ddd" strokeWidth="9" strokeLinecap="round" />
					<rect x="465" y="1180" width="150" height="230" rx="60" fill="#c88660" />
				</g>
				<g transform={`rotate(${tete} 540 1250) translate(0 ${hoche})`}>
					{/* oreilles */}
					<ellipse cx="335" cy="980" rx="42" ry="62" fill="#d48f68" />
					<ellipse cx="745" cy="980" rx="42" ry="62" fill="#d48f68" />
					{/* tête */}
					<ellipse cx="540" cy="960" rx="210" ry="265" fill="url(#peau)" filter="url(#ombre)" />
					{/* cheveux bouclés */}
					{[...Array(16)].map((_, i) => {
						const a = Math.PI * (0.95 + (i / 15) * 1.1);
						return <circle key={i} cx={540 + Math.cos(a) * 205} cy={830 + Math.sin(a) * 175} r={72 + (i % 3) * 10} fill="url(#chev)" />;
					})}
					<circle cx="460" cy="690" r="95" fill="url(#chev)" />
					<circle cx="610" cy="680" r="100" fill="url(#chev)" />
					<circle cx="540" cy="740" r="110" fill="url(#chev)" />
					{/* sourcils */}
					<path d={`M410 ${872 - vLisse * 10} Q460 ${850 - vLisse * 12} 505 ${868 - vLisse * 8}`} stroke="#2a1a12" strokeWidth="16" fill="none" strokeLinecap="round" />
					<path d={`M575 ${868 - vLisse * 8} Q620 ${850 - vLisse * 12} 670 ${872 - vLisse * 10}`} stroke="#2a1a12" strokeWidth="16" fill="none" strokeLinecap="round" />
					{/* yeux */}
					{[460, 620].map((x) => (
						<g key={x}>
							<ellipse cx={x} cy="930" rx="36" ry={cligne ? 3 : 30} fill="#fff" />
							{!cligne && <circle cx={x + 4} cy="932" r="19" fill="#3b2416" />}
							{!cligne && <circle cx={x + 10} cy="924" r="6" fill="#fff" />}
						</g>
					))}
					{/* nez */}
					<path d="M540 960 Q560 1030 530 1040" stroke="#b06c48" strokeWidth="9" fill="none" strokeLinecap="round" />
					{/* bouche */}
					<ellipse cx="540" cy="1110" rx={52 - vLisse * 10} ry={bouche / 2 + 4} fill="#5a1f1f" />
					<ellipse cx="540" cy={1110 + bouche / 4} rx={28} ry={Math.max(2, bouche / 5)} fill="#d9606a" />
					<ellipse cx="540" cy={1110 - bouche / 2 + 4} rx={40 - vLisse * 8} ry="6" fill="#fff" opacity={vLisse > 0.2 ? 0.9 : 0} />
				</g>
			</svg>
		</AbsoluteFill>
	);
};

const Telephone: React.FC = () => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = spring({frame: f, fps, config: {damping: 13, mass: 0.9}});
	const ry = interpolate(s, [0, 1], [-85, -14]) + Math.sin(f / 25) * 4;
	const rx = 10 + Math.cos(f / 30) * 3;
	const ty = interpolate(s, [0, 1], [900, 0]);
	const g = f + PHONE_IN;
	let z = 0;
	ZOOMS.forEach(([a, b]) => {
		z += spring({frame: g - a, fps, config: {damping: 16}}) - spring({frame: g - b, fps, config: {damping: 16}});
	});
	let punch = 0;
	COUPES.forEach((c) => {
		if (g >= c) punch += Math.exp(-(g - c) / 5) * 0.07;
	});
	const zoom = 1 + z * 0.75 + punch;
	const ryZ = ry * (1 - z * 0.8);
	return (
		<AbsoluteFill style={{perspective: 1800, alignItems: 'center', justifyContent: 'center'}}>
			<div
				style={{
					width: 640,
					height: 1300,
					transformStyle: 'preserve-3d',
					transform: `translateY(${ty - z * 380}px) rotateY(${ryZ}deg) rotateX(${rx * (1 - z)}deg) scale(${zoom})`,
					transformOrigin: '50% 90%',
				}}
			>
				{/* épaisseur */}
				{[...Array(10)].map((_, i) => (
					<div key={i} style={{position: 'absolute', inset: 0, borderRadius: 90, background: i === 9 ? '#4a4d55' : '#1d1f24', transform: `translateZ(${-i * 3}px)`}} />
				))}
				<div style={{position: 'absolute', inset: 0, borderRadius: 90, background: 'linear-gradient(135deg,#6b6f78,#22242a 40%,#55585f)', padding: 18, boxShadow: '0 60px 120px rgba(0,0,0,.6)'}}>
					<div style={{width: '100%', height: '100%', borderRadius: 74, overflow: 'hidden', background: '#000', position: 'relative'}}>
						<OffthreadVideo src={staticFile(ECRAN)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
						<div style={{position: 'absolute', inset: 0, background: `linear-gradient(${110 + ry}deg, rgba(255,255,255,.18), transparent 40%)`}} />
						<div style={{position: 'absolute', top: 18, left: '50%', transform: 'translateX(-50%)', width: 190, height: 52, borderRadius: 30, background: '#000'}} />
					</div>
				</div>
			</div>
		</AbsoluteFill>
	);
};

const SousTitres: React.FC = () => {
	const f = useCurrentFrame();
	const t = f / FPS;
	let cur = -1;
	mots.forEach((m, i) => {
		if (m.t <= t) cur = i;
	});
	if (cur < 0) return null;
	const debut = cur - (cur % 3);
	const groupe = mots.slice(debut, debut + 3);
	const y = f < PHONE_IN ? 1420 : 1560;
	return (
		<AbsoluteFill style={{top: y, height: 220, alignItems: 'center', justifyContent: 'flex-start', flexDirection: 'row', display: 'flex', flexWrap: 'wrap', gap: 22, padding: '0 60px', placeContent: 'center'}}>
			{groupe.map((m, i) => {
				const idx = debut + i;
				if (idx > cur) return null;
				const p = spring({frame: f - Math.round(m.t * FPS), fps: FPS, config: {damping: 9, stiffness: 220}});
				const actif = idx === cur;
				return (
					<span
						key={idx}
						style={{
							fontFamily: 'Poppins',
							fontWeight: 800,
							fontSize: 92,
							color: actif ? '#FFE000' : '#fff',
							WebkitTextStroke: '6px #000',
							paintOrder: 'stroke fill',
							textShadow: '0 8px 0 rgba(0,0,0,.55)',
							transform: `scale(${0.6 + p * 0.4}) rotate(${actif ? -3 : 0}deg)`,
							display: 'inline-block',
							textTransform: 'uppercase',
						}}
					>
						{m.m.replace(/[.,]$/, '')}
					</span>
				);
			})}
		</AbsoluteFill>
	);
};

const Titre: React.FC = () => {
	const f = useCurrentFrame();
	const p = spring({frame: f, fps: FPS, config: {damping: 12}});
	return (
		<AbsoluteFill style={{top: 170, height: 260, alignItems: 'center', transform: `scale(${p})`}}>
			<div style={{fontFamily: 'Poppins', fontWeight: 800, fontSize: 64, color: '#fff', textAlign: 'center', lineHeight: 1.15, WebkitTextStroke: '5px #000', paintOrder: 'stroke fill'}}>
				Pov : j'ai pris +5CM en
				<br />
				1MOIS et DEMI <span style={{color: '#ff2a2a'}}>‼️‼️</span>
			</div>
		</AbsoluteFill>
	);
};

const usePoppins = () => {
	const [h] = useState(() => delayRender('Poppins'));
	useEffect(() => {
		const f = new FontFace('Poppins', `url(${staticFile('fonts/poppins-latin-800-normal.woff2')})`, {weight: '800'});
		f.load().then((l) => { document.fonts.add(l); continueRender(h); }).catch(cancelRender);
	}, [h]);
};

export const Demo3D: React.FC = () => {
	usePoppins();
	const f = useCurrentFrame();
	const fondu = interpolate(f, [PHONE_IN - 6, PHONE_IN + 4], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<AbsoluteFill>
			<Fond />
			<AbsoluteFill style={{opacity: fondu}}>
				<Personne />
			</AbsoluteFill>
			<Sequence from={PHONE_IN}>
				<Telephone />
			</Sequence>
			<Titre />
			<SousTitres />
			<Audio src={staticFile(VOIX)} />
			<Sequence from={PHONE_IN - 4}>
				<Audio src={staticFile('sfx/whoosh.wav')} volume={0.22} />
			</Sequence>
			{COUPES.map((c) => (
				<Sequence key={c} from={c - 4}>
					<Audio src={staticFile('sfx/whoosh.wav')} volume={0.18} />
				</Sequence>
			))}
		</AbsoluteFill>
	);
};
