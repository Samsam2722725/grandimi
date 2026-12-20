import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

// « Trop petit pour elle » : adaptation vidéo du carrousel avant / app / 1 an après.
const FONT = "'Poppins', 'Inter', 'Arial Black', sans-serif";
const JAUNE = '#fff200';
const VIOLET = '#8b3dff';
export const DUREE = 345;
const S2 = 120; // l'appli
const S3 = 225; // 1 an plus tard

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const lerp = (f: number, a: number[], b: number[], e = Easing.out(Easing.cubic)) => interpolate(f, a, b, {...clamp, easing: e});

const Police: React.FC = () => (
	<style>{`@font-face{font-family:Poppins;font-weight:700;src:url(${staticFile('fonts/poppins-latin-700-normal.woff2')})}
@font-face{font-family:Poppins;font-weight:800;src:url(${staticFile('fonts/poppins-latin-800-normal.woff2')})}`}</style>
);

/* ---------- décor : rue de nuit ---------- */
const Rue: React.FC<{f: number}> = ({f}) => {
	const etoiles = Array.from({length: 40}, (_, i) => ({x: (i * 397) % 1080, y: (i * 211) % 700, r: 1 + (i % 3)}));
	const lueur = 0.85 + 0.15 * Math.sin(f / 6);
	return (
		<svg width={1080} height={1920} style={{position: 'absolute'}}>
			<defs>
				<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#0b1030" />
					<stop offset="0.55" stopColor="#25306a" />
					<stop offset="1" stopColor="#3a3355" />
				</linearGradient>
				<radialGradient id="halo">
					<stop offset="0" stopColor="#fff6d0" stopOpacity={0.95} />
					<stop offset="0.25" stopColor="#ffe9a0" stopOpacity={0.45} />
					<stop offset="1" stopColor="#ffe9a0" stopOpacity={0} />
				</radialGradient>
				<linearGradient id="route" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#4a4038" />
					<stop offset="1" stopColor="#1d1a1c" />
				</linearGradient>
			</defs>
			<rect width={1080} height={1920} fill="url(#ciel)" />
			{etoiles.map((s, i) => (
				<circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.3 + 0.4 * Math.abs(Math.sin(f / 15 + i))} />
			))}
			{/* sapins */}
			{[[-40, 1250, 1.3], [170, 1300, 0.9], [880, 1220, 1.4], [1060, 1300, 1]].map(([x, y, s], i) => (
				<g key={i} transform={`translate(${x},${y}) scale(${s})`}>
					{[0, 1, 2, 3, 4].map((k) => (
						<polygon key={k} points={`0,${-620 + k * 110} ${-70 - k * 32},${-470 + k * 110} ${70 + k * 32},${-470 + k * 110}`} fill={i % 2 ? '#14301f' : '#1a3a24'} />
					))}
					<rect x={-14} y={-80} width={28} height={90} fill="#1a120d" />
				</g>
			))}
			{/* maisons lointaines */}
			<rect x={0} y={1180} width={1080} height={120} fill="#2b2740" />
			{[120, 420, 700].map((x, i) => (
				<rect key={i} x={x} y={1215} width={40} height={26} fill="#ffcf7a" opacity={0.55} />
			))}
			{/* lampadaire */}
			<rect x={812} y={620} width={14} height={700} fill="#222" />
			<circle cx={819} cy={620} r={260 * lueur} fill="url(#halo)" />
			<circle cx={819} cy={620} r={34} fill="#fffbe8" />
			{/* route et trottoir */}
			<rect x={0} y={1300} width={1080} height={620} fill="url(#route)" />
			<ellipse cx={760} cy={1500} rx={420} ry={110} fill="#ffe2a0" opacity={0.12} />
			<rect x={0} y={1300} width={1080} height={10} fill="#6a5e52" />
		</svg>
	);
};

/* ---------- personnages (style webtoon) ---------- */
type Perso = {
	taille: number; // hauteur en px
	sexe: 'g' | 'f';
	cheveux: string;
	tenue: 'uniforme' | 'raglan' | 'chemisier';
	carre?: boolean;
	sac?: boolean;
	regard: 1 | -1; // 1 = regarde à droite
	cheveuxLongs?: boolean;
	rougit?: number;
	bouche?: 'neutre' | 'triste' | 'sourire';
};

const Personnage: React.FC<Perso & {x: number; sol: number}> = (p) => {
	const H = 1000; // dessin de base : 1000 px de haut, tête en haut
	const s = p.taille / H;
	const peau = '#ffe1cf';
	const veste = p.tenue === 'uniforme' ? '#2a2440' : p.tenue === 'raglan' ? '#cfcfd6' : '#f4f4f8';
	const manche = p.tenue === 'raglan' ? '#2b3366' : veste;
	const bas = p.tenue === 'uniforme' ? '#2a2440' : p.tenue === 'chemisier' ? '#141418' : '#b9c6c8';
	return (
		<g transform={`translate(${p.x},${p.sol}) scale(${s * p.regard},${s}) translate(0,${-H})`}>
			<ellipse cx={0} cy={H} rx={150} ry={22} fill="#000" opacity={0.35} />
			{/* jambes */}
			{p.sexe === 'f' && p.tenue === 'uniforme' ? (
				<>
					<rect x={-55} y={600} width={40} height={380} rx={18} fill={peau} />
					<rect x={10} y={600} width={40} height={380} rx={18} fill={peau} />
					<path d="M-110 470 L110 470 L125 660 L-125 660 Z" fill={bas} />
				</>
			) : p.sexe === 'f' ? (
				<path d="M-95 480 L95 480 L110 985 L-110 985 Z" fill={bas} />
			) : (
				<>
					<path d="M-90 500 L-5 500 L-12 985 L-80 985 Z" fill={bas} />
					<path d="M5 500 L90 500 L82 985 L12 985 Z" fill={bas} />
				</>
			)}
			<rect x={-85} y={970} width={78} height={26} rx={12} fill="#111" />
			<rect x={8} y={970} width={78} height={26} rx={12} fill="#111" />
			{/* buste */}
			<path d="M-110 205 Q0 180 110 205 L125 520 L-125 520 Z" fill={veste} stroke="#0003" strokeWidth={4} />
			{p.tenue === 'uniforme' && (
				<>
					<path d="M-35 205 L0 330 L35 205 Z" fill="#fff" />
					<path d="M-8 225 L8 225 L14 360 L0 380 L-14 360 Z" fill="#a3122e" />
					<path d="M-35 205 L-10 420 M35 205 L10 420" stroke="#120f22" strokeWidth={5} />
				</>
			)}
			{p.tenue === 'raglan' && <text x={0} y={330} textAnchor="middle" fontSize={40} fontWeight={800} fill="#c9a0a0" opacity={0.7} transform="scale(-1,1)" fontFamily={FONT}>ODD</text>}
			{p.tenue === 'chemisier' && (
				<>
					<path d="M-55 205 L-45 520 M55 205 L45 520" stroke="#111" strokeWidth={10} />
					<path d="M-25 205 L0 240 L25 205" stroke="#bbb" strokeWidth={4} fill="none" />
				</>
			)}
			{/* bras */}
			<path d="M-112 215 Q-150 360 -130 520" stroke={manche} strokeWidth={60} fill="none" strokeLinecap="round" />
			<path d="M112 215 Q150 360 130 520" stroke={manche} strokeWidth={60} fill="none" strokeLinecap="round" />
			<circle cx={-128} cy={545} r={28} fill={peau} />
			<circle cx={128} cy={545} r={28} fill={peau} />
			{p.sac && (<g><rect x={-40} y={400} width={230} height={160} rx={40} fill="#f2f2f2" stroke="#111" strokeWidth={8} /><rect x={-40} y={455} width={230} height={26} fill="#222" /></g>)}
			{/* cou + tête */}
			<rect x={-26} y={150} width={52} height={70} fill="#f1c9b5" />
			{p.carre && <path d="M-105 40 Q-125 180 -95 200 L100 200 Q120 150 105 40 Z" fill={p.cheveux} />}
			{p.cheveuxLongs && <path d="M-105 40 Q-140 250 -95 330 L95 330 Q140 250 105 40 Z" fill={p.cheveux} />}
			<ellipse cx={8} cy={85} rx={92} ry={105} fill={peau} />
			{/* oeil (profil 3/4) */}
			<ellipse cx={52} cy={88} rx={16} ry={22} fill="#1d1630" />
			<circle cx={57} cy={80} r={6} fill="#fff" />
			<path d="M30 58 Q55 48 78 60" stroke="#1d1630" strokeWidth={6} fill="none" />
			{p.bouche === 'triste' && <path d="M50 150 Q62 140 74 150" stroke="#9a4a44" strokeWidth={5} fill="none" />}
			{p.bouche === 'sourire' && <path d="M48 142 Q62 156 76 142" stroke="#9a4a44" strokeWidth={5} fill="none" />}
			{(!p.bouche || p.bouche === 'neutre') && <path d="M52 148 L72 148" stroke="#9a4a44" strokeWidth={5} />}
			{p.rougit ? <ellipse cx={45} cy={122} rx={22} ry={9} fill="#ff6f8a" opacity={0.6 * p.rougit} /> : null}
			{/* cheveux */}
			{p.sexe === 'g' ? (
				<path d="M-90 80 Q-110 -10 -30 -30 Q40 -50 95 0 Q115 30 100 60 Q80 30 60 50 Q40 20 20 45 Q0 15 -20 50 Q-50 40 -60 110 Z" fill={p.cheveux} />
			) : (
				<path d="M-100 110 Q-120 -20 -10 -25 Q90 -30 105 40 Q100 60 90 70 Q60 20 0 30 Q-40 35 -60 70 Q-70 100 -100 110 Z" fill={p.cheveux} />
			)}
		</g>
	);
};

/* ---------- textes ---------- */
const Titre: React.FC<{texte: string; debut: number; y: number; taille?: number; couleur?: string}> = ({texte, debut, y, taille = 78, couleur = '#fff'}) => {
	const f = useCurrentFrame();
	const mots = texte.split(' ');
	return (
		<div style={{position: 'absolute', top: y, width: '100%', textAlign: 'center', padding: '0 60px', boxSizing: 'border-box', fontFamily: FONT, fontWeight: 800, fontSize: taille, lineHeight: 1.12, color: couleur, WebkitTextStroke: '3px #000', paintOrder: 'stroke', textShadow: '0 6px 0 #000, 0 0 30px #0009'}}>
			{mots.map((m, i) => {
				const d = debut + i * 3;
				const sc = interpolate(f, [d, d + 4, d + 7], [0.4, 1.15, 1], clamp);
				return (
					<span key={i} style={{display: 'inline-block', marginRight: '0.25em', opacity: f >= d ? 1 : 0, transform: `scale(${sc})`}}>
						{m}
					</span>
				);
			})}
		</div>
	);
};

const Bulle: React.FC<{texte: string; debut: number; x: number; y: number; largeur?: number}> = ({texte, debut, x, y, largeur = 640}) => {
	const f = useCurrentFrame();
	const n = Math.max(0, Math.floor((f - debut) / 1.2));
	if (f < debut) return null;
	const sc = interpolate(f, [debut, debut + 6], [0.6, 1], {...clamp, easing: Easing.out(Easing.back(2))});
	return (
		<div style={{position: 'absolute', left: x, top: y, width: largeur, transform: `translate(-50%,0) scale(${sc})`, fontFamily: FONT, fontWeight: 700, fontSize: 56, lineHeight: 1.15, color: '#fff', textAlign: 'center', WebkitTextStroke: '2px #000', paintOrder: 'stroke', textShadow: '0 4px 0 #000'}}>
			« {texte.slice(0, n)}
			{n >= texte.length ? ' »' : ''}
		</div>
	);
};

const Etiquette: React.FC<{age: string; taille: string; x: number; y: number; debut: number; couleur?: string}> = ({age, taille, x, y, debut, couleur = '#fff'}) => {
	const f = useCurrentFrame();
	const sc = interpolate(f, [debut, debut + 5, debut + 9], [0, 1.2, 1], clamp);
	return (
		<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-100%) scale(${sc})`, fontFamily: FONT, fontWeight: 800, fontSize: 74, lineHeight: 1, color: couleur, textAlign: 'center', WebkitTextStroke: '3px #000', paintOrder: 'stroke', textShadow: '0 5px 0 #000'}}>
			<div>{age}</div>
			<div>{taille}</div>
		</div>
	);
};

const Lien: React.FC<{debut: number; y: number}> = ({debut, y}) => {
	const f = useCurrentFrame();
	const sc = interpolate(f, [debut, debut + 5, debut + 9], [0, 1.15, 1], clamp);
	return (
		<div style={{position: 'absolute', top: y, width: '100%', display: 'flex', justifyContent: 'center'}}>
			<div style={{transform: `scale(${sc})`, background: '#ff5a1f', color: '#fff', fontFamily: FONT, fontWeight: 800, fontSize: 60, padding: '14px 36px', borderRadius: 60, boxShadow: '0 8px 0 #0006'}}>🔗 grandimi.com</div>
		</div>
	);
};

/* ---------- plans ---------- */
const SOL = 1660;

const PlanRejet: React.FC = () => {
	const f = useCurrentFrame();
	const zoom = lerp(f, [0, S2], [1, 1.08], Easing.inOut(Easing.quad));
	return (
		<AbsoluteFill style={{transform: `scale(${zoom})`, transformOrigin: '50% 55%'}}>
			<Rue f={f} />
			<svg width={1080} height={1920} style={{position: 'absolute'}}>
				<Personnage x={380} sol={SOL} taille={760} sexe="g" cheveux="#d77b5a" tenue="uniforme" regard={1} />
				<Personnage x={700} sol={SOL} taille={940} sexe="f" cheveux="#1a1530" tenue="uniforme" regard={-1} cheveuxLongs sac />
			</svg>
			<Etiquette age="18" taille="1m75" x={380} y={SOL - 790} debut={0} />
			<Titre texte="« Désolée, t'es trop petit pour moi »" debut={0} y={500} taille={70} />
		</AbsoluteFill>
	);
};

const Telephone: React.FC<{src: string; x: number; debut: number; angle: number}> = ({src, x, debut, angle}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame: f - debut, fps, config: {damping: 13, mass: 0.8}});
	const y = interpolate(p, [0, 1], [1500, 0]);
	return (
		<div style={{position: 'absolute', left: x, top: 640 + y, width: 430, height: 880, transform: `translateX(-50%) rotate(${angle}deg)`, borderRadius: 58, background: '#0d0b14', padding: 14, boxShadow: `0 0 50px ${VIOLET}cc, 0 30px 60px #000a`, border: `4px solid ${VIOLET}`}}>
			<Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', borderRadius: 46}} />
		</div>
	);
};

const PlanAppli: React.FC = () => {
	const f = useCurrentFrame();
	const zoom = lerp(f, [0, S3 - S2], [1, 1.06], Easing.inOut(Easing.quad));
	const ic = interpolate(f, [14, 20, 24], [0, 1.15, 1], clamp);
	return (
		<AbsoluteFill style={{transform: `scale(${zoom})`}}>
			<Rue f={f + S2} />
			<AbsoluteFill style={{background: '#0007'}} />
			<Telephone src="episodes/partie-5/images/routine.png" x={300} debut={0} angle={-4} />
			<Telephone src="revanche/ui.png" x={780} debut={4} angle={4} />
			<div style={{position: 'absolute', left: 860, top: 470, width: 190, height: 190, borderRadius: 50, background: VIOLET, transform: `scale(${ic}) rotate(4deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px #0008'}}>
				<svg width={120} height={170} viewBox="0 0 120 170"><circle cx={60} cy={22} r={20} fill="#fff" /><rect x={28} y={48} width={64} height={70} rx={14} fill="#fff" /><rect x={34} y={110} width={22} height={60} rx={8} fill="#fff" /><rect x={64} y={110} width={22} height={60} rx={8} fill="#fff" /></svg>
			</div>
			<Titre texte="Un pote m'a conseillé d'essayer ça" debut={0} y={330} taille={78} />
		</AbsoluteFill>
	);
};

const PlanRevanche: React.FC = () => {
	const f = useCurrentFrame();
	const zoom = lerp(f, [0, DUREE - S3], [1, 1.08], Easing.inOut(Easing.quad));
	return (
		<AbsoluteFill style={{transform: `scale(${zoom})`, transformOrigin: '50% 50%'}}>
			<Rue f={f + S3} />
			<svg width={1080} height={1920} style={{position: 'absolute'}}>
				<Personnage x={660} sol={SOL} taille={1080} sexe="g" cheveux="#141218" tenue="raglan" regard={-1} />
				<Personnage x={330} sol={SOL} taille={860} sexe="f" cheveux="#2a2230" tenue="chemisier" regard={1} carre rougit={1} />
			</svg>
			<Titre texte="1 an plus tard" debut={0} y={200} taille={92} />
			<Etiquette age="1m85" taille="19" x={860} y={560} debut={0} />
			<Bulle texte="Waouh il est trop grand…" debut={-1000} x={300} y={700} largeur={520} />
		</AbsoluteFill>
	);
};

export const Revanche: React.FC = () => (
	<AbsoluteFill style={{background: '#000'}}>
		<Police />
		<Sequence durationInFrames={S2}><PlanRejet /></Sequence>
		<Sequence from={S2} durationInFrames={S3 - S2}><PlanAppli /></Sequence>
		<Sequence from={S3}><PlanRevanche /></Sequence>
		<Audio src={staticFile('sfx/music.wav')} volume={0.08} />
		<Sequence from={S2}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.22} /></Sequence>
		<Sequence from={S3}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.22} /></Sequence>
	</AbsoluteFill>
);
