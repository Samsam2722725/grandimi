import React from 'react';
import {Easing, interpolate} from 'remotion';

// Personnage articulé dessiné en SVG. Une pose = angles des deux bras + forme des mains.
// a = angle de l'épaule depuis la verticale (vers l'extérieur), e = pli du coude (même sens).
export type Main = 'paume' | 'index' | 'poing';
export type Bras = {a: number; e: number; m: Main};
export type Pose = {g: Bras; d: Bras; yeux?: 'ouverts' | 'rieurs'};

const B = (a: number, e: number, m: Main = 'paume'): Bras => ({a, e, m});
export const POSES: Record<string, Pose> = {
	repos: {g: B(14, 8), d: B(14, 8)},
	ouvert: {g: B(55, 50), d: B(55, 50)},
	index: {g: B(14, 8), d: B(25, 150, 'index')},
	indexG: {g: B(25, 150, 'index'), d: B(14, 8)},
	montre: {g: B(14, 8), d: B(72, 38)},
	montreG: {g: B(72, 38), d: B(14, 8)},
	leves: {g: B(150, 15), d: B(150, 15)},
	victoire: {g: B(140, 32, 'poing'), d: B(140, 32, 'poing'), yeux: 'rieurs'},
	poitrine: {g: B(14, 8), d: B(12, -140, 'poing')},
	explique: {g: B(40, 70), d: B(25, 150, 'index')},
	content: {g: B(55, 50), d: B(55, 50), yeux: 'rieurs'},
};

export type PoseCle = {t: number; pose: string};

const PEAU = '#f3c9a6';
const PEAU_OMBRE = '#e3ad86';
const PULL = '#1d1d21';
const PULL_CLAIR = '#2b2b31';
const CHEVEUX = '#8b5a36';
const CHEVEUX_FONCE = '#6e4427';

const L1 = 200;
const L2 = 175;

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// Pose interpolée à l'instant t (transition de 5 images comme l'original).
const poseA = (cles: PoseCle[], t: number): {g: Bras; d: Bras; rieurs: number} => {
	let i = 0;
	while (i + 1 < cles.length && cles[i + 1].t <= t) i++;
	const cur = POSES[cles[i].pose];
	const prev = i > 0 ? POSES[cles[i - 1].pose] : cur;
	const p = interpolate(t, [cles[i].t, cles[i].t + 5 / 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
	const mix = (x: Bras, y: Bras): Bras => ({a: lerp(x.a, y.a, p), e: lerp(x.e, y.e, p), m: p < 0.5 ? x.m : y.m});
	return {g: mix(prev.g, cur.g), d: mix(prev.d, cur.d), rieurs: cur.yeux === 'rieurs' ? p : prev.yeux === 'rieurs' ? 1 - p : 0};
};

const MainSvg: React.FC<{m: Main}> = ({m}) => {
	// Dessinée le long de l'axe +y (le bout des doigts vers +y), centrée sur le poignet.
	if (m === 'poing') {
		return (
			<g>
				<rect x={-40} y={0} width={80} height={72} rx={30} fill={PEAU} stroke={PEAU_OMBRE} strokeWidth={4} />
				{[-22, 0, 22].map((x) => (
					<path key={x} d={`M ${x - 9} 52 q 9 12 18 0`} stroke={PEAU_OMBRE} strokeWidth={4} fill="none" />
				))}
			</g>
		);
	}
	if (m === 'index') {
		return (
			<g>
				<rect x={-38} y={0} width={76} height={66} rx={28} fill={PEAU} stroke={PEAU_OMBRE} strokeWidth={4} />
				<rect x={-12} y={40} width={26} height={78} rx={13} fill={PEAU} stroke={PEAU_OMBRE} strokeWidth={4} />
				<rect x={20} y={8} width={28} height={40} rx={14} fill={PEAU} stroke={PEAU_OMBRE} strokeWidth={4} />
			</g>
		);
	}
	return (
		<g>
			<rect x={-40} y={0} width={80} height={70} rx={30} fill={PEAU} stroke={PEAU_OMBRE} strokeWidth={4} />
			{[-27, -9, 9, 27].map((x, i) => (
				<rect key={x} x={x - 9} y={46} width={18} height={[46, 56, 54, 44][i]} rx={9} fill={PEAU} stroke={PEAU_OMBRE} strokeWidth={4} />
			))}
			<rect x={34} y={6} width={22} height={50} rx={11} fill={PEAU} stroke={PEAU_OMBRE} strokeWidth={4} transform="rotate(-35 40 10)" />
		</g>
	);
};

const BrasSvg: React.FC<{b: Bras; cote: 1 | -1; sx: number; sy: number}> = ({b, cote, sx, sy}) => {
	const r = (d: number) => (d * Math.PI) / 180;
	const ex = sx + cote * L1 * Math.sin(r(b.a));
	const ey = sy + L1 * Math.cos(r(b.a));
	const a2 = b.a + b.e;
	const hx = ex + cote * L2 * Math.sin(r(a2));
	const hy = ey + L2 * Math.cos(r(a2));
	// angle SVG pour orienter la main le long de l'avant-bras
	const rot = (Math.atan2(hy - ey, hx - ex) * 180) / Math.PI - 90;
	return (
		<g>
			<line x1={sx} y1={sy} x2={ex} y2={ey} stroke={PULL} strokeWidth={78} strokeLinecap="round" />
			<line x1={ex} y1={ey} x2={hx} y2={hy} stroke={PULL} strokeWidth={68} strokeLinecap="round" />
			<line x1={ex} y1={ey} x2={hx} y2={hy} stroke={PULL_CLAIR} strokeWidth={10} strokeLinecap="round" opacity={0.5} />
			<g transform={`translate(${hx} ${hy}) rotate(${rot}) scale(${cote} 1)`}>
				<MainSvg m={b.m} />
			</g>
		</g>
	);
};

export const Perso: React.FC<{t: number; cles: PoseCle[]; parle: number}> = ({t, cles, parle}) => {
	const {g, d, rieurs} = poseA(cles, t);
	const souffle = Math.sin(t * 2.1) * 5;
	const tete = Math.sin(t * 1.3) * 2.2;
	// clignement toutes les ~3,2 s, 4 images
	const cyc = (t + 0.7) % 3.2;
	const cligne = cyc < 0.13 ? 0.12 : 1;
	const yeuxH = Math.min(cligne, 1 - rieurs * 0.9);
	const bouche = parle;
	return (
		<svg viewBox="0 0 1080 720" width={1080} height={720} style={{overflow: 'visible'}}>
			<defs>
				<radialGradient id="ombre-sol" cx="50%" cy="50%" r="50%">
					<stop offset="0%" stopColor="#000" stopOpacity={0.16} />
					<stop offset="100%" stopColor="#000" stopOpacity={0} />
				</radialGradient>
			</defs>
			<g transform={`translate(0 ${souffle})`}>
				{/* buste */}
				<path d="M 250 760 C 260 560 300 480 400 455 L 680 455 C 780 480 820 560 830 760 Z" fill={PULL} />
				<path d="M 470 455 Q 540 500 610 455" stroke={PULL_CLAIR} strokeWidth={14} fill="none" />
				{/* cou */}
				<rect x={492} y={360} width={96} height={110} rx={30} fill={PEAU_OMBRE} />
				{/* tête */}
				<g transform={`rotate(${tete} 540 300)`}>
					<ellipse cx={392} cy={295} rx={30} ry={40} fill={PEAU_OMBRE} />
					<ellipse cx={688} cy={295} rx={30} ry={40} fill={PEAU_OMBRE} />
					<ellipse cx={540} cy={270} rx={152} ry={168} fill={PEAU} />
					{/* cheveux */}
					<path d="M 386 250 C 380 120 470 80 545 86 C 640 88 705 140 696 250 C 680 205 650 180 600 172 C 560 200 470 205 420 190 C 400 210 392 230 386 250 Z" fill={CHEVEUX} />
					<path d="M 430 140 C 480 110 560 105 610 125" stroke={CHEVEUX_FONCE} strokeWidth={10} fill="none" strokeLinecap="round" />
					{/* sourcils */}
					<path d="M 438 222 Q 478 206 512 220" stroke={CHEVEUX_FONCE} strokeWidth={11} fill="none" strokeLinecap="round" />
					<path d="M 568 220 Q 602 206 642 222" stroke={CHEVEUX_FONCE} strokeWidth={11} fill="none" strokeLinecap="round" />
					{/* yeux */}
					{[478, 602].map((x) => (
						<g key={x} transform={`translate(${x} 275) scale(1 ${yeuxH})`}>
							<ellipse cx={0} cy={0} rx={38} ry={34} fill="#fff" stroke="#3a2a22" strokeWidth={4} />
							<circle cx={0} cy={2} r={22} fill="#3d7fd6" />
							<circle cx={0} cy={2} r={11} fill="#14203a" />
							<circle cx={8} cy={-7} r={6} fill="#fff" />
						</g>
					))}
					{rieurs > 0.5 &&
						[478, 602].map((x) => <path key={x} d={`M ${x - 32} 280 Q ${x} 252 ${x + 32} 280`} stroke="#3a2a22" strokeWidth={8} fill="none" strokeLinecap="round" />)}
					{/* joues */}
					<circle cx={438} cy={335} r={28} fill="#f08f8f" opacity={0.35} />
					<circle cx={642} cy={335} r={28} fill="#f08f8f" opacity={0.35} />
					{/* nez */}
					<path d="M 532 305 Q 540 335 552 322" stroke={PEAU_OMBRE} strokeWidth={7} fill="none" strokeLinecap="round" />
					{/* bouche */}
					{bouche > 0.08 ? (
						<g>
							<path d={`M 492 365 Q 540 ${365 + 14} 588 365 Q 576 ${370 + 48 * bouche} 540 ${372 + 52 * bouche} Q 504 ${370 + 48 * bouche} 492 365 Z`} fill="#7a2230" />
							<ellipse cx={540} cy={366 + 36 * bouche} rx={24} ry={10 * bouche} fill="#e0606e" />
							<rect x={506} y={364} width={68} height={10} rx={4} fill="#fff" />
						</g>
					) : (
						<path d="M 498 368 Q 540 396 582 368" stroke="#7a2230" strokeWidth={9} fill="none" strokeLinecap="round" />
					)}
				</g>
				{/* bras */}
				<BrasSvg b={g} cote={-1} sx={360} sy={505} />
				<BrasSvg b={d} cote={1} sx={720} sy={505} />
			</g>
		</svg>
	);
};
