import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';

// « Trop petit pour elle » : le carrousel avant / appli / 1 an après, en vidéo cinématique.
const FONT = "'Poppins', 'Inter', sans-serif";
const VIOLET = '#8b3dff';
export const DUREE = 345;
const S2 = 115;
const S3 = 228;
const T = 9; // durée du glissé entre deux images (comme un carrousel)

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const lerp = (f: number, a: number[], b: number[], e = Easing.inOut(Easing.quad)) => interpolate(f, a, b, {...clamp, easing: e});

const Police: React.FC = () => (
	<style>{`@font-face{font-family:Poppins;font-weight:700;src:url(${staticFile('fonts/poppins-latin-700-normal.woff2')})}
@font-face{font-family:Poppins;font-weight:800;src:url(${staticFile('fonts/poppins-latin-800-normal.woff2')})}`}</style>
);

/* ================= décor : rue de nuit ================= */
const rnd = (i: number) => {
	const x = Math.sin(i * 12.9898) * 43758.5453;
	return x - Math.floor(x);
};

const Sapin: React.FC<{x: number; y: number; h: number; teinte: string; eclaire?: number}> = ({x, y, h, teinte, eclaire = 0}) => {
	const etages = 14;
	return (
		<g transform={`translate(${x},${y})`}>
			<rect x={-h * 0.02} y={-h * 0.12} width={h * 0.04} height={h * 0.14} fill="#120c08" />
			{Array.from({length: etages}, (_, k) => {
				const t = k / (etages - 1);
				const yy = -h + t * h * 0.92;
				const w = h * (0.06 + 0.3 * t);
				const pts: string[] = [];
				const n = 9;
				for (let j = 0; j <= n; j++) {
					const u = j / n;
					const xx = -w + 2 * w * u;
					const dent = (j % 2 ? 0.12 : 0) * h * 0.1 + rnd(k * 31 + j) * h * 0.02;
					pts.push(`${xx},${yy + h * 0.1 - dent}`);
				}
				return (
					<g key={k}>
						<polygon points={`0,${yy - h * 0.02} ${pts.join(' ')}`} fill={teinte} />
						{eclaire > 0 && <polygon points={`0,${yy - h * 0.02} ${pts.slice(n / 2).join(' ')}`} fill="#d8e07a" opacity={eclaire * (0.25 + 0.5 * t)} />}
					</g>
				);
			})}
		</g>
	);
};

const Rue: React.FC<{f: number; lampeX?: number; flou?: number}> = ({f, lampeX = 230, flou = 2.2}) => {
	const lueur = 0.94 + 0.06 * Math.sin(f / 5) * Math.sin(f / 13);
	const particules = Array.from({length: 26}, (_, i) => {
		const a = f / (30 + rnd(i) * 30) + i;
		return {x: lampeX + Math.cos(a) * (40 + rnd(i + 3) * 170), y: 560 + Math.sin(a * 1.3) * (40 + rnd(i + 7) * 160), r: 1.5 + rnd(i + 9) * 2.5, o: 0.3 + 0.6 * rnd(i + 11)};
	});
	return (
		<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute'}}>
			<defs>
				<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#060a22" />
					<stop offset="0.45" stopColor="#1a2458" />
					<stop offset="0.7" stopColor="#2f3a6e" />
					<stop offset="1" stopColor="#4a3f5c" />
				</linearGradient>
				<radialGradient id="halo">
					<stop offset="0" stopColor="#fffdf0" stopOpacity={1} />
					<stop offset="0.08" stopColor="#fff3c4" stopOpacity={0.9} />
					<stop offset="0.3" stopColor="#ffe08a" stopOpacity={0.28} />
					<stop offset="1" stopColor="#ffd070" stopOpacity={0} />
				</radialGradient>
				<radialGradient id="flaque" cx="0.5" cy="0.5" r="0.5">
					<stop offset="0" stopColor="#ffd98a" stopOpacity={0.35} />
					<stop offset="1" stopColor="#ffd98a" stopOpacity={0} />
				</radialGradient>
				<linearGradient id="route" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#3b3433" />
					<stop offset="1" stopColor="#121014" />
				</linearGradient>
				<linearGradient id="herbe" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#4d5a2a" />
					<stop offset="1" stopColor="#1f2612" />
				</linearGradient>
				<filter id="flouFond"><feGaussianBlur stdDeviation={flou} /></filter>
				<filter id="flouLoin"><feGaussianBlur stdDeviation={flou * 2.2} /></filter>
			</defs>
			<rect width={1080} height={1920} fill="url(#ciel)" />
			{Array.from({length: 70}, (_, i) => (
				<circle key={i} cx={rnd(i) * 1080} cy={rnd(i + 99) * 760} r={0.8 + rnd(i + 7) * 1.6} fill="#fff" opacity={(0.25 + 0.5 * rnd(i + 5)) * (0.7 + 0.3 * Math.sin(f / 9 + i))} />
			))}
			{/* arrière-plan flou : bâtiments, arbres lointains */}
			<g filter="url(#flouLoin)">
				<path d="M0 1230 L0 1110 L140 1110 L140 1150 L330 1150 L330 1095 L520 1095 L520 1160 L760 1160 L760 1120 L1080 1120 L1080 1230 Z" fill="#221f36" />
				{[60, 240, 390, 610, 830, 960].map((x, i) => <rect key={i} x={x} y={1170 - (i % 2) * 30} width={34} height={22} fill="#ffcf7a" opacity={0.6} />)}
				<Sapin x={-30} y={1240} h={820} teinte="#0f2216" />
				<Sapin x={1010} y={1240} h={900} teinte="#0f2216" />
			</g>
			{/* fils électriques */}
			<path d="M0 820 Q540 900 1080 790" stroke="#0a0a12" strokeWidth={3} fill="none" opacity={0.8} />
			<path d="M0 870 Q540 950 1080 845" stroke="#0a0a12" strokeWidth={2.5} fill="none" opacity={0.7} />
			<g filter="url(#flouFond)">
				<Sapin x={120} y={1260} h={1050} teinte="#17301d" eclaire={0.9} />
				<Sapin x={880} y={1260} h={980} teinte="#142a1a" eclaire={0.15} />
				{/* trottoir, herbe, route */}
				<rect x={0} y={1230} width={1080} height={60} fill="url(#herbe)" />
				<rect x={0} y={1285} width={1080} height={16} fill="#6f6458" />
				<rect x={0} y={1300} width={1080} height={620} fill="url(#route)" />
				<ellipse cx={lampeX + 60} cy={1420} rx={520} ry={130} fill="url(#flaque)" />
				<rect x={0} y={1600} width={1080} height={4} fill="#a99" opacity={0.15} />
				{/* poteau */}
				<rect x={lampeX - 7} y={560} width={14} height={740} fill="#1b1a1d" />
				<rect x={lampeX - 3} y={560} width={4} height={740} fill="#6a6255" opacity={0.6} />
			</g>
			{/* lampe et halo (net, au-dessus du flou) */}
			<circle cx={lampeX} cy={560} r={420 * lueur} fill="url(#halo)" />
			<circle cx={lampeX} cy={560} r={30} fill="#fffef6" />
			{particules.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#fff6c8" opacity={p.o * lueur} />)}
		</svg>
	);
};

/* ================= personnages de profil ================= */
type Perso = {
	x: number;
	sol: number;
	taille: number; // px, des pieds au sommet du crâne
	regard: 1 | -1; // 1 = regarde vers la droite
	f: number;
	modele: 'garcon1' | 'fille1' | 'garcon2' | 'fille2';
	lumiere: 1 | -1; // côté d'où vient la lampe (1 = droite de l'écran)
};

const TRAIT = '#1a1426';

const Personnage: React.FC<Perso> = ({x, sol, taille, regard, f, modele, lumiere}) => {
	const s = taille / 1000;
	const resp = 1 + 0.006 * Math.sin(f / 14 + x);
	const cligne = (f + Math.round(x)) % 95 < 3;
	const id = `${modele}${Math.round(x)}`;
	const L = lumiere * regard; // >0 : la lampe éclaire le visage
	const peau = '#ffdccb';
	const peauOmbre = '#e9b5a2';
	const est = (m: string) => modele === m;
	const fille = est('fille1') || est('fille2');
	const tenue = est('garcon1') || est('fille1') ? {haut: '#2c2742', hautClair: '#463f66', bas: '#25213a'} : est('garcon2') ? {haut: '#cfd0d6', hautClair: '#f0f0f4', bas: '#bcc8c9'} : {haut: '#f2f2f6', hautClair: '#ffffff', bas: '#111116'};
	const cheveux = est('garcon1') ? ['#c96f4d', '#f0a27f'] : ['#16131f', '#3d3658'];
	const tete = est('garcon2') ? 'rotate(10 0 80)' : est('fille2') ? 'rotate(-6 0 80)' : est('garcon1') ? 'rotate(-5 0 80)' : 'rotate(6 0 80)';
	return (
		<g transform={`translate(${x},${sol}) scale(${s * regard},${s * resp}) translate(0,-1000)`}>
			<defs>
				<linearGradient id={`h${id}`} x1={L > 0 ? 0 : 1} y1="0" x2={L > 0 ? 1 : 0} y2="0">
					<stop offset="0" stopColor={tenue.haut} />
					<stop offset="1" stopColor={tenue.hautClair} />
				</linearGradient>
				<linearGradient id={`p${id}`} x1={L > 0 ? 0 : 1} y1="0" x2={L > 0 ? 1 : 0} y2="0">
					<stop offset="0" stopColor={peauOmbre} />
					<stop offset="0.6" stopColor={peau} />
				</linearGradient>
				<linearGradient id={`c${id}`} x1="0" y1="0" x2="0.4" y2="1">
					<stop offset="0" stopColor={cheveux[1]} />
					<stop offset="0.5" stopColor={cheveux[0]} />
				</linearGradient>
			</defs>
			{/* ombre au sol */}
			<ellipse cx={10} cy={1000} rx={120} ry={16} fill="#000" opacity={0.45} />

			{/* cheveux longs derrière */}
			{est('fille1') && <path d="M-62 40 Q-95 200 -80 470 Q-40 490 -10 470 Q-20 300 10 170 Z" fill={`url(#c${id})`} stroke={TRAIT} strokeWidth={3} />}

			{/* jambes */}
			{fille ? (
				est('fille1') ? (
					<>
						<path d="M-30 610 L-26 965 L4 965 L6 610 Z" fill={peauOmbre} stroke={TRAIT} strokeWidth={3} />
						<path d="M0 610 L6 965 L36 965 L34 610 Z" fill={peau} stroke={TRAIT} strokeWidth={3} />
						<path d="M-46 440 L50 440 L66 640 L-56 640 Z" fill={tenue.bas} stroke={TRAIT} strokeWidth={3} />
						<path d="M-20 450 L-24 635 M20 450 L28 635" stroke="#0005" strokeWidth={3} />
					</>
				) : (
					<path d="M-48 450 L48 450 L62 975 L-56 975 Z" fill={tenue.bas} stroke={TRAIT} strokeWidth={3} />
				)
			) : (
				<>
					<path d="M-38 460 L4 460 L-4 970 L-40 970 Z" fill={tenue.bas} stroke={TRAIT} strokeWidth={3} filter="brightness(0.8)" />
					<path d="M-8 460 L40 460 L34 970 L-2 970 Z" fill={tenue.bas} stroke={TRAIT} strokeWidth={3} />
					{est('garcon2') && <path d="M5 480 Q12 600 8 700" stroke="#8a9a9b" strokeWidth={3} fill="none" />}
				</>
			)}
			{/* chaussures */}
			<path d="M-42 960 L8 960 Q70 965 74 990 L-42 992 Z" fill="#141216" stroke={TRAIT} strokeWidth={3} />
			<path d="M-20 964 L24 964 Q84 970 88 996 L-20 998 Z" fill="#1d1b20" stroke={TRAIT} strokeWidth={3} />

			{/* buste */}
			<path d="M-46 182 Q0 166 44 186 Q60 320 48 470 L-46 470 Q-58 320 -46 182 Z" fill={`url(#h${id})`} stroke={TRAIT} strokeWidth={3.5} />
			{(est('garcon1') || est('fille1')) && (
				<>
					<path d="M34 186 L46 260 L40 330" fill="#fff" stroke={TRAIT} strokeWidth={2.5} />
					<path d="M38 196 L48 270 L42 340 L36 270 Z" fill="#a3122e" stroke={TRAIT} strokeWidth={2} />
					<path d="M20 188 Q30 280 46 300" stroke={TRAIT} strokeWidth={3} fill="none" />
					<circle cx={40} cy={380} r={5} fill="#0a0812" />
				</>
			)}
			{est('garcon2') && (
				<>
					<path d="M-46 182 Q-10 175 20 184 L-60 330 Z" fill="#283068" />
					
				</>
			)}
			{est('fille2') && (
				<>
					<path d="M14 186 L4 470 M-24 186 L-30 470" stroke="#111" strokeWidth={9} />
					<path d="M30 186 Q38 196 44 190" stroke="#999" strokeWidth={3} fill="none" />
				</>
			)}
			{/* sac (fille 1) */}
			{est('fille1') && (
				<g>
					<path d="M-40 190 L62 470" stroke="#151515" strokeWidth={12} />
					<path d="M-10 420 Q-14 600 40 610 L150 600 Q172 520 160 420 Z" fill="#f4f4f4" stroke={TRAIT} strokeWidth={4} />
					<path d="M-12 470 L162 462" stroke="#1d1d1d" strokeWidth={22} />
					<path d="M-8 560 L160 548" stroke="#1d1d1d" strokeWidth={10} />
				</g>
			)}

			{/* bras */}
			{(() => {
				const manche = est('garcon2') ? '#283068' : `url(#h${id})`;
				const coude = est('fille1') ? 'Q30 320 70 430' : 'Q14 330 18 470';
				const main = est('fille1') ? [70, 440] : [18, 485];
				return (
					<>
						<path d={`M-6 200 ${coude}`} stroke={TRAIT} strokeWidth={50} fill="none" strokeLinecap="round" />
						<path d={`M-6 200 ${coude}`} stroke={manche} strokeWidth={43} fill="none" strokeLinecap="round" />
						{(est('garcon1') || est('fille1')) && <path d={`M-6 200 ${coude}`} stroke="#fff" strokeWidth={43} fill="none" strokeDasharray="0 270 14 999" />}
						<ellipse cx={main[0]} cy={main[1] + 8} rx={20} ry={26} fill={`url(#p${id})`} stroke={TRAIT} strokeWidth={3} />
					</>
				);
			})()}

			{/* cou et tête */}
			<path d="M-16 120 L-16 190 L20 190 L18 120 Z" fill={peauOmbre} stroke={TRAIT} strokeWidth={3} />
			<g transform={tete}>
				{/* visage de profil */}
				<path d="M-56 50 Q-62 -8 2 -12 Q58 -10 64 46 L66 82 Q70 88 78 100 Q72 106 66 108 L66 118 Q68 126 62 128 Q60 140 52 146 Q30 158 0 150 Q-44 136 -56 96 Z" fill={`url(#p${id})`} stroke={TRAIT} strokeWidth={3.5} />
				<path d="M-14 82 Q-26 92 -14 108 Q-4 104 -6 92 Z" fill={peauOmbre} stroke={TRAIT} strokeWidth={2.5} />
				{/* oeil */}
				{cligne ? (
					<path d="M30 86 Q42 92 54 86" stroke={TRAIT} strokeWidth={4} fill="none" />
				) : (
					<g>
						<path d="M28 74 Q44 66 58 74 L57 100 Q44 106 30 100 Z" fill="#fff" />
						<ellipse cx={47} cy={88} rx={10} ry={14} fill={est('garcon1') ? '#4a3a6a' : '#1f1830'} />
						<ellipse cx={49} cy={90} rx={5} ry={7} fill="#0a0810" />
						<circle cx={51} cy={82} r={3.5} fill="#fff" />
						<path d="M26 74 Q44 62 60 72" stroke={TRAIT} strokeWidth={fille ? 6 : 4.5} fill="none" strokeLinecap="round" />
						{fille && <path d="M58 72 L66 66 M56 70 L62 62" stroke={TRAIT} strokeWidth={3} />}
					</g>
				)}
				<path d={fille ? 'M28 58 Q44 52 58 58' : 'M26 56 Q44 48 60 58'} stroke={cheveux[0]} strokeWidth={5} fill="none" strokeLinecap="round" />
				{est('garcon1') && <path d="M22 72 L64 72 M22 102 L64 102 M22 72 L22 102 M64 72 L64 102" stroke="#555a6a" strokeWidth={2.5} fill="none" opacity={0.85} />}
				{/* bouche */}
				<path d={est('fille2') ? 'M48 128 Q56 132 60 128' : 'M46 130 L60 128'} stroke="#9b4c48" strokeWidth={3} fill="none" strokeLinecap="round" />
				{est('fille2') && (
					<>
						<ellipse cx={36} cy={114} rx={22} ry={9} fill="#ff6f8a" opacity={0.55} />
						<path d="M26 112 L30 118 M34 112 L38 118 M42 112 L46 118" stroke="#e0485e" strokeWidth={2} opacity={0.7} />
					</>
				)}
				{/* cheveux */}
				{est('garcon1') && (
					<path d="M-62 92 Q-78 10 -20 -26 Q30 -46 66 -12 Q84 10 74 44 Q66 30 58 42 Q60 60 46 52 Q40 66 30 54 Q20 70 12 52 Q-6 64 -10 44 Q-30 60 -40 110 Q-50 112 -62 92 Z" fill={`url(#c${id})`} stroke={TRAIT} strokeWidth={3.5} />
				)}
				{est('fille1') && (
					<path d="M-66 120 Q-80 0 -10 -22 Q60 -36 74 30 Q76 50 70 60 Q50 30 30 34 Q10 28 -10 50 Q-34 66 -40 140 Z" fill={`url(#c${id})`} stroke={TRAIT} strokeWidth={3.5} />
				)}
				{est('garcon2') && (
					<path d="M-64 110 Q-84 0 -10 -30 Q60 -46 80 20 Q90 60 76 112 Q68 96 64 112 Q60 90 52 106 Q46 84 38 100 Q24 70 10 72 Q-20 64 -34 120 Z" fill={`url(#c${id})`} stroke={TRAIT} strokeWidth={3.5} />
				)}
				{est('fille2') && (
					<path d="M-70 150 Q-86 10 -10 -24 Q66 -36 76 34 Q76 60 72 70 Q60 44 46 50 Q40 36 20 40 Q0 38 -10 60 Q-20 110 -30 160 Q-50 166 -70 150 Z" fill={`url(#c${id})`} stroke={TRAIT} strokeWidth={3.5} />
				)}
				{/* reflet de cheveux */}
				<path d="M-30 -4 Q10 -20 46 -4" stroke="#fff" strokeOpacity={0.35} strokeWidth={6} fill="none" strokeLinecap="round" />
			</g>
		</g>
	);
};

/** Halo blanc doux autour des personnages (comme sur le carrousel). */
const Halo: React.FC<{children: React.ReactNode; id: string}> = ({children, id}) => (
	<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute'}}>
		<defs>
			<filter id={id} x="-20%" y="-20%" width="140%" height="140%">
				<feMorphology in="SourceAlpha" operator="dilate" radius={6} result="d" />
				<feGaussianBlur in="d" stdDeviation={14} result="b" />
				<feFlood floodColor="#e8ecff" floodOpacity={0.75} />
				<feComposite in2="b" operator="in" result="g" />
				<feDropShadow dx={0} dy={0} stdDeviation={0} floodOpacity={0} />
				<feMerge>
					<feMergeNode in="g" />
					<feMergeNode in="SourceGraphic" />
				</feMerge>
			</filter>
		</defs>
		<g filter={`url(#${id})`}>{children}</g>
	</svg>
);

/* ================= finition cinéma ================= */
const Cinema: React.FC<{f: number}> = ({f}) => (
	<>
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,10,0.72) 100%)'}} />
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(20,40,120,0.18), rgba(255,170,80,0.08))', mixBlendMode: 'overlay'}} />
		<svg width={1080} height={1920} style={{position: 'absolute', opacity: 0.11, mixBlendMode: 'overlay'}}>
			<filter id="grain">
				<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 30} />
			</filter>
			<rect width={1080} height={1920} filter="url(#grain)" />
		</svg>
	</>
);

/* ================= textes (comme sur le carrousel) ================= */
const Texte: React.FC<{children: React.ReactNode; x: number; y: number; taille?: number; align?: 'center' | 'left'; f: number; delai?: number; largeur?: number}> = ({children, x, y, taille = 62, align = 'center', f, delai = 0, largeur = 900}) => {
	const o = interpolate(f, [delai, delai + 6], [0, 1], clamp);
	const sc = interpolate(f, [delai, delai + 8], [1.08, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				width: largeur,
				transform: `translateX(${align === 'center' ? '-50%' : '0'}) scale(${sc})`,
				opacity: o,
				textAlign: align,
				fontFamily: FONT,
				fontWeight: 700,
				fontSize: taille,
				lineHeight: 1.08,
				color: '#fff',
				textShadow: '0 0 6px #000, 0 0 12px #000, 0 2px 3px #000',
				filter: 'blur(0px)',
			}}
		>
			{children}
		</div>
	);
};

/* ================= image 1 : le rejet ================= */
const Image1: React.FC<{f: number}> = ({f}) => {
	const z = lerp(f, [0, S2], [1.04, 1.12]);
	const px = lerp(f, [0, S2], [0, -18]);
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{transform: `scale(${z * 1.02}) translateX(${px * 0.4}px)`}}>
				<Rue f={f} lampeX={230} />
			</AbsoluteFill>
			<AbsoluteFill style={{transform: `scale(${z}) translateX(${px}px)`, transformOrigin: '50% 60%'}}>
				<Halo id="halo1">
					<Personnage modele="garcon1" x={380} sol={2020} taille={1180} regard={1} f={f} lumiere={-1} />
					<Personnage modele="fille1" x={700} sol={2020} taille={1460} regard={-1} f={f} lumiere={-1} />
				</Halo>
				<Texte f={f} x={720} y={300} taille={64} largeur={640}>
					“Désolée, t’es trop
					<br />
					petit pour moi”
				</Texte>
				<Texte f={f} x={300} y={640} taille={66} align="left" largeur={300} delai={4}>
					18
					<br />
					&nbsp;1m75
				</Texte>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/* ================= image 2 : les mains et l'appli ================= */
const Main: React.FC<{gauche?: boolean}> = ({gauche}) => (
	<svg width={560} height={1000} viewBox="0 0 560 1000" style={{position: 'absolute', left: 0, top: 0, transform: gauche ? 'scaleX(-1)' : undefined}}>
		<defs>
			<linearGradient id="peauMain" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stopColor="#f6dcbb" />
				<stop offset="1" stopColor="#c89c74" />
			</linearGradient>
		</defs>
		<path d="M170 1000 L200 700 L380 700 L400 1000 Z" fill="url(#peauMain)" stroke="#3a2a22" strokeWidth={4} />
		<path d="M60 360 Q70 300 140 290 L440 290 Q520 300 520 380 L500 720 Q440 790 290 790 Q130 790 90 700 Z" fill="url(#peauMain)" stroke="#3a2a22" strokeWidth={4} />
		{[[85, 40], [185, -10], [295, -5], [400, 50]].map(([x, top], i) => (
			<path key={i} d={`M${x} 330 L${x + 4} ${top + 40} Q${x + 36} ${top - 14} ${x + 70} ${top + 40} L${x + 74} 330 Z`} fill="url(#peauMain)" stroke="#3a2a22" strokeWidth={4} />
		))}
		{[[85, 40], [185, -10], [295, -5], [400, 50]].map(([x, top], i) => (
			<path key={'o' + i} d={`M${x + 20} ${top + 22} Q${x + 36} ${top + 10} ${x + 52} ${top + 22}`} stroke="#fff" strokeOpacity={0.5} strokeWidth={4} fill="none" />
		))}
	</svg>
);

const Pouce: React.FC<{gauche?: boolean}> = ({gauche}) => (
	<svg width={560} height={1000} viewBox="0 0 560 1000" style={{position: 'absolute', left: 0, top: 0, transform: gauche ? 'scaleX(-1)' : undefined}}>
		<path d="M505 640 Q560 560 548 470 Q540 430 505 438 Q478 446 478 500 Q474 560 440 610 Z" fill="#ecc8a0" stroke="#3a2a22" strokeWidth={4} />
		<path d="M498 450 Q520 444 532 462" stroke="#fff" strokeOpacity={0.6} strokeWidth={5} fill="none" />
	</svg>
);

const Tel: React.FC<{src: string}> = ({src}) => (
	<div style={{position: 'absolute', left: 110, top: 120, width: 340, height: 660, borderRadius: 46, background: '#07060c', padding: 10, boxShadow: `0 0 0 4px #e6dcff, 0 0 40px ${VIOLET}`}}>
		<Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', borderRadius: 38}} />
	</div>
);

const Image2: React.FC<{f: number}> = ({f}) => {
	const z = lerp(f, [0, S3 - S2], [1.0, 1.07]);
	const monte = lerp(f, [0, 14], [90, 0], Easing.out(Easing.cubic));
	const flot = Math.sin(f / 12) * 6;
	const ic = interpolate(f, [8, 14, 18], [0, 1.12, 1], clamp);
	return (
		<AbsoluteFill>
			<Rue f={f + S2} lampeX={560} flou={6} />
			<AbsoluteFill style={{background: 'rgba(5,5,15,0.35)'}} />
			<AbsoluteFill style={{transform: `scale(${z})`}}>
				<div style={{position: 'absolute', left: -20, top: 640 + monte + flot, transform: 'rotate(-7deg) scale(0.92)'}}>
					<Main gauche />
					<div style={{position: 'absolute', left: 0, top: 0, transform: 'scaleX(1)'}}>
						<Tel src="episodes/partie-5/images/routine.png" />
					</div>
					<Pouce gauche />
				</div>
				<div style={{position: 'absolute', left: 540, top: 600 + monte - flot, transform: 'rotate(6deg) scale(0.92)'}}>
					<Main />
					<Tel src="revanche/ui.png" />
					<Pouce />
					<div style={{position: 'absolute', left: 360, top: -90, width: 190, height: 200, borderRadius: 46, background: `linear-gradient(145deg, #a764ff, ${VIOLET} 55%, #6420d8)`, transform: `scale(${ic}) rotate(-4deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 14px 40px #000a, inset 0 2px 0 #fff6'}}>
						<svg width={96} height={150} viewBox="0 0 120 170">
							<circle cx={60} cy={22} r={20} fill="#fff" />
							<rect x={28} y={48} width={64} height={70} rx={14} fill="#fff" />
							<rect x={34} y={110} width={22} height={60} rx={8} fill="#fff" />
							<rect x={64} y={110} width={22} height={60} rx={8} fill="#fff" />
						</svg>
					</div>
				</div>
				<Texte f={f} x={540} y={360} taille={70} largeur={860}>
					Un pote m’a conseillé
					<br />
					d’essayer ça
				</Texte>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/* ================= image 3 : 1 an plus tard ================= */
const Image3: React.FC<{f: number}> = ({f}) => {
	const z = lerp(f, [0, DUREE - S3], [1.03, 1.11]);
	const px = lerp(f, [0, DUREE - S3], [0, 14]);
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{transform: `scale(${z * 1.02}) translateX(${px * 0.4}px)`}}>
				<Rue f={f + S3} lampeX={850} />
			</AbsoluteFill>
			<AbsoluteFill style={{transform: `scale(${z}) translateX(${px}px)`, transformOrigin: '50% 55%'}}>
				<Halo id="halo3">
					<Personnage modele="fille2" x={360} sol={2020} taille={1210} regard={1} f={f} lumiere={1} />
					<Personnage modele="garcon2" x={600} sol={2020} taille={1560} regard={-1} f={f} lumiere={1} />
				</Halo>
				<Texte f={f} x={120} y={260} taille={74} align="left" largeur={600}>
					1 an plus tard
				</Texte>
				<Texte f={f} x={740} y={300} taille={70} align="left" largeur={300} delai={4}>
					1m85
					<br />
					&nbsp;&nbsp;19
				</Texte>
				<Texte f={f} x={60} y={900} taille={58} align="left" largeur={620} delai={10}>
					“Waouh il est trop grand…”
				</Texte>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/* ================= montage : glissé façon carrousel ================= */
const Glisse: React.FC<{f: number; debut: number; children: (f: number) => React.ReactNode; fin?: number}> = ({f, debut, fin, children}) => {
	if (f < debut - T || (fin !== undefined && f >= fin)) return null;
	const entree = interpolate(f, [debut - T, debut], [1080, 0], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const sortie = fin !== undefined ? interpolate(f, [fin - T, fin], [0, -1080], {...clamp, easing: Easing.inOut(Easing.cubic)}) : 0;
	const v = Math.abs(entree + sortie);
	const flou = v > 5 && v < 1075 ? 10 : 0;
	return <AbsoluteFill style={{transform: `translateX(${entree + sortie}px)`, filter: flou ? `blur(${flou}px)` : undefined}}>{children(f - debut)}</AbsoluteFill>;
};

export const Revanche: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
			<Police />
			<Glisse f={f} debut={0} fin={S2}>{(g) => <Image1 f={g} />}</Glisse>
			<Glisse f={f} debut={S2} fin={S3}>{(g) => <Image2 f={g} />}</Glisse>
			<Glisse f={f} debut={S3}>{(g) => <Image3 f={g} />}</Glisse>
			<Cinema f={f} />
			<Audio src={staticFile('sfx/music.wav')} volume={0.08} />
			<Sequence from={S2 - T}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.2} /></Sequence>
			<Sequence from={S3 - T}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.2} /></Sequence>
		</AbsoluteFill>
	);
};
