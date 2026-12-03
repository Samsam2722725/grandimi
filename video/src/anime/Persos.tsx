import React from 'react';

/* Personnages dessinés en SVG, style « papier découpé » de l'original :
 * contours brun foncé épais, formes simples, joues roses. Chaque pièce est animable. */

export const TRAIT = '#3a2416';
export const PEAU = '#f3c9a1';
const SW = 7;

export type Humeur = 'neutre' | 'fache' | 'triste' | 'content' | 'surpris' | 'determine';

type Visage = {humeur: Humeur; cligne?: boolean; tremble?: number; regard?: number};

const Yeux: React.FC<{cligne?: boolean; regard?: number; humeur: Humeur}> = ({cligne, regard = 0, humeur}) => {
	const dx = regard * 6;
	const oeil = (x: number) =>
		cligne ? (
			<path d={`M${x - 16} 0 Q${x} 8 ${x + 16} 0`} stroke={TRAIT} strokeWidth={6} fill="none" strokeLinecap="round" />
		) : (
			<g>
				<ellipse cx={x} cy={0} rx={15} ry={humeur === 'surpris' ? 21 : 18} fill="#fff" stroke={TRAIT} strokeWidth={5} />
				<circle cx={x + dx} cy={3} r={10} fill={TRAIT} />
				<circle cx={x + dx + 4} cy={-2} r={3.5} fill="#fff" />
				{humeur === 'triste' && <path d={`M${x - 12} 20 Q${x} 26 ${x + 12} 20`} stroke="#8fb7e8" strokeWidth={4} fill="none" />}
			</g>
		);
	return (
		<g>
			{oeil(-38)}
			{oeil(38)}
		</g>
	);
};

const Sourcils: React.FC<{humeur: Humeur}> = ({humeur}) => {
	const f = humeur === 'fache' || humeur === 'determine';
	const t = humeur === 'triste';
	const s = (x: number, sens: number) => {
		const yIn = f ? -22 : t ? -38 : -34;
		const yOut = f ? -38 : t ? -26 : -34;
		return <path d={`M${x - 18 * sens} ${yOut} L${x + 14 * sens} ${yIn}`} stroke={TRAIT} strokeWidth={7} strokeLinecap="round" />;
	};
	return (
		<g>
			{s(-38, 1)}
			{s(38, -1)}
		</g>
	);
};

const Bouche: React.FC<{humeur: Humeur; tremble?: number}> = ({humeur, tremble = 0}) => {
	const j = Math.sin(tremble * 2.4) * 2.5;
	switch (humeur) {
		case 'content':
			return <path d="M-22 50 Q0 74 22 50 Z" fill="#b5413b" stroke={TRAIT} strokeWidth={5} strokeLinejoin="round" />;
		case 'surpris':
			return <ellipse cx={0} cy={58} rx={11} ry={14} fill="#b5413b" stroke={TRAIT} strokeWidth={5} />;
		case 'fache':
			return <path d="M-20 64 Q0 50 20 64" stroke={TRAIT} strokeWidth={6} fill="none" strokeLinecap="round" />;
		case 'triste':
			return <path d={`M-18 ${64 + j} Q-9 ${54 + j} 0 ${58 - j} Q9 ${54 + j} 18 ${64 + j}`} stroke={TRAIT} strokeWidth={6} fill="none" strokeLinecap="round" />;
		case 'determine':
			return <path d="M-16 58 L16 56" stroke={TRAIT} strokeWidth={6} strokeLinecap="round" />;
		default:
			return <path d="M-14 56 Q0 64 14 56" stroke={TRAIT} strokeWidth={6} fill="none" strokeLinecap="round" />;
	}
};

const Tete: React.FC<Visage & {cheveux: React.ReactNode; avant?: React.ReactNode}> = ({humeur, cligne, tremble, regard, cheveux, avant}) => (
	<g>
		{cheveux}
		<ellipse cx={-92} cy={10} rx={16} ry={22} fill={PEAU} stroke={TRAIT} strokeWidth={SW} />
		<ellipse cx={92} cy={10} rx={16} ry={22} fill={PEAU} stroke={TRAIT} strokeWidth={SW} />
		<ellipse cx={0} cy={0} rx={92} ry={100} fill={PEAU} stroke={TRAIT} strokeWidth={SW} />
		{avant}
		<ellipse cx={-56} cy={36} rx={17} ry={10} fill="#f29a9a" opacity={0.7} />
		<ellipse cx={56} cy={36} rx={17} ry={10} fill="#f29a9a" opacity={0.7} />
		<g transform="translate(0,4)">
			<Yeux cligne={cligne} regard={regard} humeur={humeur} />
		</g>
		<Sourcils humeur={humeur} />
		<Bouche humeur={humeur} tremble={tremble} />
	</g>
);

const Bras: React.FC<{x: number; angle: number; couleur: string; long?: number; main?: React.ReactNode}> = ({x, angle, couleur, long = 150, main}) => (
	<g transform={`translate(${x},0) rotate(${angle})`}>
		<rect x={-17} y={0} width={34} height={long} rx={17} fill={couleur} stroke={TRAIT} strokeWidth={SW} />
		<circle cx={0} cy={long + 6} r={19} fill={PEAU} stroke={TRAIT} strokeWidth={SW} />
		{main}
	</g>
);

/* Garçon : x,y = pieds au sol (centre). Hauteur ~ 520 * echelle. */
export type GarconProps = Visage & {
	x: number;
	y: number;
	echelle?: number;
	brasG?: number;
	brasD?: number;
	pas?: number; // phase de marche (0 = immobile)
	crete?: number; // 0 = cheveux normaux, 1 = crête au gel
	maillot?: string;
	cheveuxC?: string;
	assis?: boolean;
	court?: boolean; // jean trop court
	gel?: number; // 0..1 gel qui coule
	sweat?: boolean;
	tient?: React.ReactNode; // objet dans la main droite
};

export const Garcon: React.FC<GarconProps> = ({x, y, echelle = 1, brasG = 8, brasD = -8, pas = 0, crete = 0, maillot = '#5fb563', cheveuxC = '#7a4a26', tient, assis, court, gel = 0, sweat, ...v}) => {
	const j1 = Math.sin(pas) * 14;
	const rebond = pas ? Math.abs(Math.sin(pas)) * -8 : 0;
	const cheveux = (
		<g>
			<path d="M-96 -10 Q-104 -96 -20 -112 Q40 -124 86 -84 Q108 -50 96 -8 Q70 -70 0 -70 Q-60 -70 -96 -10 Z" fill={cheveuxC} stroke={TRAIT} strokeWidth={SW} strokeLinejoin="round" />
			{crete > 0 && (
				<path
					d={`M-50 -80 L-40 ${-80 - 150 * crete} L-18 -96 L0 ${-96 - 190 * crete} L18 -96 L40 ${-80 - 150 * crete} L52 -80 Z`}
					fill="#7a4a26"
					stroke={TRAIT}
					strokeWidth={SW}
					strokeLinejoin="round"
				/>
			)}
		</g>
	);
	return (
		<g transform={`translate(${x},${y + rebond}) scale(${echelle})`}>
			<g transform={assis ? 'translate(0,140)' : undefined}>
			{/* jambes */}
			{assis ? (
				<g>
					<rect x={-80} y={-60} width={160} height={52} rx={24} fill="#3f6fb5" stroke={TRAIT} strokeWidth={SW} />
					<ellipse cx={-90} cy={-14} rx={30} ry={16} fill="#f4f1ea" stroke={TRAIT} strokeWidth={SW} />
					<ellipse cx={90} cy={-14} rx={30} ry={16} fill="#f4f1ea" stroke={TRAIT} strokeWidth={SW} />
				</g>
			) : (
				[-26, 26].map((lx, k) => (
					<g key={k} transform={`translate(${lx},-150) rotate(${k ? -j1 : j1})`}>
						{court && <rect x={-15} y={90} width={30} height={50} fill={PEAU} stroke={TRAIT} strokeWidth={SW} />}
						<rect x={-19} y={0} width={38} height={court ? 100 : 140} rx={16} fill="#3f6fb5" stroke={TRAIT} strokeWidth={SW} />
						<ellipse cx={k ? 4 : -4} cy={144} rx={30} ry={14} fill="#f4f1ea" stroke={TRAIT} strokeWidth={SW} />
					</g>
				))
			)}
			{/* bras derrière le corps */}
			<g transform="translate(0,-330)">
				<Bras x={-66} angle={brasG + j1 * 0.6} couleur={maillot} />
				<Bras x={66} angle={brasD - j1 * 0.6} couleur={maillot} main={tient} />
			</g>
			{/* corps */}
			<rect x={-78} y={-345} width={156} height={205} rx={46} fill={maillot} stroke={TRAIT} strokeWidth={SW} />
			<path d="M-30 -345 Q0 -318 30 -345" stroke={TRAIT} strokeWidth={6} fill="none" />
			{sweat && (
				<g>
					<path d="M-70 -350 Q0 -300 70 -350" stroke={TRAIT} strokeWidth={7} fill={maillot} />
					<path d="M-50 -220 L50 -220 L60 -160 L-60 -160 Z" fill={maillot} stroke={TRAIT} strokeWidth={6} />
					<path d="M-14 -330 L-18 -270 M14 -330 L18 -270" stroke="#f4f1ea" strokeWidth={6} strokeLinecap="round" />
				</g>
			)}
			{/* tête */}
			<g transform="translate(0,-440)">
				<Tete
					{...v}
					cheveux={cheveux}
					avant={
						gel > 0 ? (
							<g fill="#9fd8f0" stroke={TRAIT} strokeWidth={4} opacity={0.95}>
								{[-60, -20, 30, 66].map((gx, i) => (
									<path key={i} d={`M${gx - 9} -60 L${gx + 9} -60 L${gx + 7} ${-60 + gel * (60 + i * 25)} Q${gx} ${-48 + gel * (60 + i * 25)} ${gx - 7} ${-60 + gel * (60 + i * 25)} Z`} />
								))}
							</g>
						) : undefined
					}
				/>
			</g>
			</g>
		</g>
	);
};

/* Cousin : plus grand, cheveux blonds, t-shirt orange. */
export const Cousin: React.FC<Omit<GarconProps, 'crete' | 'maillot'>> = ({x, y, ...p}) => (
	<g transform={`translate(${x},${y}) scale(1,1.12) translate(${-x},${-y})`}>
		<Garcon {...p} x={x} y={y} maillot="#f08a3c" cheveuxC="#e9c15a" />
	</g>
);

/* Opérateur du manège : gilet bleu marine, manches rouges, moustache, crâne dégarni. */
export const Operateur: React.FC<{x: number; y: number; echelle?: number; brasD?: number; pas?: number; humeur?: Humeur; regle?: boolean}> = ({
	x,
	y,
	echelle = 1,
	brasD = -10,
	pas = 0,
	humeur = 'neutre',
	regle,
}) => {
	const j1 = Math.sin(pas) * 12;
	return (
		<g transform={`translate(${x},${y}) scale(${echelle})`}>
			<g transform={`translate(-30,-260) rotate(${j1})`}>
				<rect x={-22} y={0} width={44} height={250} rx={18} fill="#2f3446" stroke={TRAIT} strokeWidth={SW} />
				<ellipse cx={-6} cy={252} rx={34} ry={14} fill="#3a2416" />
			</g>
			<g transform={`translate(30,-260) rotate(${-j1})`}>
				<rect x={-22} y={0} width={44} height={250} rx={18} fill="#2f3446" stroke={TRAIT} strokeWidth={SW} />
				<ellipse cx={6} cy={252} rx={34} ry={14} fill="#3a2416" />
			</g>
			<g transform="translate(0,-560)">
				<Bras x={92} angle={-10 - j1 * 0.5} couleur="#d9413a" long={230} />
				<Bras
					x={-92}
					angle={brasD}
					couleur="#d9413a"
					long={230}
					main={
						regle ? (
							<g transform={`translate(0,236) rotate(${180 - brasD})`}>
								<rect x={-20} y={-14} width={300} height={34} rx={6} fill="#f2c94c" stroke={TRAIT} strokeWidth={6} />
								{Array.from({length: 12}, (_, i) => (
									<line key={i} x1={i * 24} y1={-14} x2={i * 24} y2={i % 2 ? -2 : 4} stroke={TRAIT} strokeWidth={4} />
								))}
							</g>
						) : null
					}
				/>
			</g>
			<rect x={-112} y={-585} width={224} height={340} rx={44} fill="#2b3a67" stroke={TRAIT} strokeWidth={SW} />
			<rect x={-30} y={-585} width={60} height={110} fill="#d9413a" stroke={TRAIT} strokeWidth={5} />
			<g transform="translate(0,-690)">
				<Tete
					humeur={humeur}
					cheveux={<path d="M-98 10 Q-100 -40 -70 -60 L-60 -10 Z M98 10 Q100 -40 70 -60 L60 -10 Z" fill="#8a8a8a" stroke={TRAIT} strokeWidth={SW} />}
					avant={<path d="M-46 30 Q-24 14 0 28 Q24 14 46 30 Q30 44 0 36 Q-30 44 -46 30 Z" fill="#5a3a22" stroke={TRAIT} strokeWidth={5} />}
				/>
			</g>
		</g>
	);
};

/* Clown en bois : pancarte sur le ventre, bras vert tendu à hauteur limite. */
export const Clown: React.FC<{x: number; y: number; echelle?: number; usure?: number}> = ({x, y, echelle = 1}) => (
	<g transform={`translate(${x},${y}) scale(${echelle})`}>
		{/* socle */}
		<rect x={-140} y={-30} width={280} height={40} rx={14} fill="#b4703a" stroke={TRAIT} strokeWidth={SW} />
		{/* jambes */}
		<rect x={-90} y={-190} width={70} height={170} rx={12} fill="#f2c94c" stroke={TRAIT} strokeWidth={SW} />
		<rect x={20} y={-190} width={70} height={170} rx={12} fill="#3f6fb5" stroke={TRAIT} strokeWidth={SW} />
		<ellipse cx={-60} cy={-24} rx={52} ry={20} fill="#d9413a" stroke={TRAIT} strokeWidth={SW} />
		<ellipse cx={60} cy={-24} rx={52} ry={20} fill="#d9413a" stroke={TRAIT} strokeWidth={SW} />
		{/* bras tendu (la limite) : part de l'épaule droite vers la gauche */}
		<g transform="translate(100,-590)">
			<path d="M0 0 Q120 -150 330 -110" stroke={TRAIT} strokeWidth={70} fill="none" strokeLinecap="round" />
			<path d="M0 0 Q120 -150 330 -110" stroke="#4fae5a" strokeWidth={56} fill="none" strokeLinecap="round" />
			<path d="M0 0 Q120 -150 330 -110" stroke="#f2c94c" strokeWidth={10} strokeDasharray="14 30" fill="none" />
			<g transform="translate(340,-112)">
				<ellipse cx={0} cy={0} rx={40} ry={34} fill="#fff" stroke={TRAIT} strokeWidth={SW} />
				<path d="M-14 -4 L14 -4" stroke={TRAIT} strokeWidth={6} strokeLinecap="round" />
				<path d="M-4 -34 L-4 -60" stroke={TRAIT} strokeWidth={18} strokeLinecap="round" />
				<path d="M-4 -34 L-4 -60" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
			</g>
		</g>
		{/* corps / pancarte */}
		<rect x={-150} y={-560} width={300} height={380} rx={22} fill="#f2c94c" stroke={TRAIT} strokeWidth={SW} />
		<rect x={-130} y={-540} width={260} height={340} rx={14} fill="#fffaf0" stroke="#d9413a" strokeWidth={8} />
		<g fontFamily="'Poppins', sans-serif" fontWeight={800} textAnchor="middle">
			<text x={0} y={-470} fontSize={50} fill="#d9413a">TU DOIS</text>
			<text x={0} y={-405} fontSize={42} fill="#2b4fa8">ÊTRE AUSSI</text>
			<text x={0} y={-335} fontSize={54} fill="#d9413a">GRAND</text>
			<text x={0} y={-265} fontSize={48} fill="#2b4fa8">QUE MOI</text>
		</g>
		{/* collerette */}
		{Array.from({length: 7}, (_, i) => (
			<circle key={i} cx={-120 + i * 40} cy={-565} r={24} fill={i % 2 ? '#4fae5a' : '#3f6fb5'} stroke={TRAIT} strokeWidth={6} />
		))}
		{/* tête */}
		<g transform="translate(0,-660)">
			<circle cx={-96} cy={0} r={34} fill="#f08a3c" stroke={TRAIT} strokeWidth={SW} />
			<circle cx={96} cy={0} r={34} fill="#f08a3c" stroke={TRAIT} strokeWidth={SW} />
			<circle cx={0} cy={0} r={96} fill="#fffaf0" stroke={TRAIT} strokeWidth={SW} />
			<path d="M-70 -66 L0 -250 L70 -66 Z" fill="#3f6fb5" stroke={TRAIT} strokeWidth={SW} strokeLinejoin="round" />
			<circle cx={0} cy={-256} r={20} fill="#f2c94c" stroke={TRAIT} strokeWidth={6} />
			<circle cx={-34} cy={-18} r={9} fill={TRAIT} />
			<circle cx={34} cy={-18} r={9} fill={TRAIT} />
			<circle cx={0} cy={12} r={26} fill="#e0322d" stroke={TRAIT} strokeWidth={6} />
			<path d="M-44 44 Q0 82 44 44" stroke="#e0322d" strokeWidth={10} fill="none" strokeLinecap="round" />
		</g>
	</g>
);

export const Ballon: React.FC<{x: number; y: number; t: number; fil?: number}> = ({x, y, t, fil = 260}) => {
	const b = Math.sin(t * 1.3) * 10;
	return (
		<g>
			<path d={`M${x} ${y} Q${x + 20 + b} ${y - fil / 2} ${x + b} ${y - fil}`} stroke={TRAIT} strokeWidth={4} fill="none" />
			<ellipse cx={x + b} cy={y - fil - 70} rx={62} ry={74} fill="#e0322d" stroke={TRAIT} strokeWidth={7} />
			<ellipse cx={x + b - 22} cy={y - fil - 100} rx={14} ry={22} fill="#fff" opacity={0.6} />
		</g>
	);
};

/* Adulte générique : coiffure, haut, bas. */
export type AdulteProps = {
	x: number;
	y: number;
	echelle?: number;
	humeur?: Humeur;
	cligne?: boolean;
	regard?: number;
	coiffure: 'chignon' | 'long' | 'gris' | 'chauve' | 'court' | 'toque';
	cheveuxC?: string;
	haut: string;
	bas?: string;
	brasG?: number;
	brasD?: number;
	pas?: number;
	lunettes?: boolean;
	moustache?: boolean;
	tientD?: React.ReactNode;
	peau?: string;
	taille?: number; // 1 = adulte
};

export const Adulte: React.FC<AdulteProps> = ({x, y, echelle = 1, humeur = 'neutre', cligne, regard, coiffure, cheveuxC = '#6b3f22', haut, bas = '#2f3446', brasG = 8, brasD = -8, pas = 0, lunettes, moustache, tientD, taille = 1}) => {
	const j1 = Math.sin(pas) * 12;
	const L = 250 * taille;
	const cheveux =
		coiffure === 'chauve' ? (
			<path d="M-98 10 Q-100 -40 -70 -60 L-60 -10 Z M98 10 Q100 -40 70 -60 L60 -10 Z" fill="#8a8a8a" stroke={TRAIT} strokeWidth={SW} />
		) : coiffure === 'long' ? (
			<path d="M-110 160 Q-130 -110 0 -116 Q130 -110 110 160 Q60 170 70 40 Q40 -40 0 -60 Q-40 -40 -70 40 Q-60 170 -110 160 Z" fill={cheveuxC} stroke={TRAIT} strokeWidth={SW} strokeLinejoin="round" />
		) : coiffure === 'toque' ? (
			<g>
				<rect x={-80} y={-150} width={160} height={70} fill="#fff" stroke={TRAIT} strokeWidth={SW} />
				<circle cx={-50} cy={-170} r={45} fill="#fff" stroke={TRAIT} strokeWidth={SW} />
				<circle cx={50} cy={-170} r={45} fill="#fff" stroke={TRAIT} strokeWidth={SW} />
				<circle cx={0} cy={-190} r={50} fill="#fff" stroke={TRAIT} strokeWidth={SW} />
			</g>
		) : (
			<g>
				{coiffure === 'chignon' && <circle cx={0} cy={-120} r={52} fill={cheveuxC} stroke={TRAIT} strokeWidth={SW} />}
				{coiffure === 'gris' && <circle cx={0} cy={-110} r={60} fill="#c9c9c9" stroke={TRAIT} strokeWidth={SW} />}
				<path d="M-96 10 Q-104 -100 0 -108 Q104 -100 96 10 Q70 -60 0 -62 Q-70 -60 -96 10 Z" fill={coiffure === 'gris' ? '#c9c9c9' : cheveuxC} stroke={TRAIT} strokeWidth={SW} strokeLinejoin="round" />
			</g>
		);
	return (
		<g transform={`translate(${x},${y}) scale(${echelle})`}>
			{[-30, 30].map((lx, k) => (
				<g key={k} transform={`translate(${lx},${-L - 10}) rotate(${k ? -j1 : j1})`}>
					<rect x={-22} y={0} width={44} height={L} rx={18} fill={bas} stroke={TRAIT} strokeWidth={SW} />
					<ellipse cx={k ? 6 : -6} cy={L + 2} rx={34} ry={14} fill="#3a2416" />
				</g>
			))}
			<g transform={`translate(0,${-L - 300})`}>
				<Bras x={-92} angle={brasG + j1 * 0.5} couleur={haut} long={220} />
				<Bras x={92} angle={brasD - j1 * 0.5} couleur={haut} long={220} main={tientD} />
			</g>
			<rect x={-108} y={-L - 330} width={216} height={330} rx={44} fill={haut} stroke={TRAIT} strokeWidth={SW} />
			<path d={`M-30 ${-L - 330} L0 ${-L - 280} L30 ${-L - 330}`} fill="#fff" stroke={TRAIT} strokeWidth={5} />
			<g transform={`translate(0,${-L - 430})`}>
				<Tete
					humeur={humeur}
					cligne={cligne}
					regard={regard}
					cheveux={cheveux}
					avant={
						<g>
							{lunettes && (
								<g fill="none" stroke={TRAIT} strokeWidth={5}>
									<circle cx={-38} cy={4} r={26} />
									<circle cx={38} cy={4} r={26} />
									<path d="M-12 4 L12 4" />
								</g>
							)}
							{moustache && <path d="M-46 30 Q-24 14 0 28 Q24 14 46 30 Q30 44 0 36 Q-30 44 -46 30 Z" fill="#5a3a22" stroke={TRAIT} strokeWidth={5} />}
						</g>
					}
				/>
			</g>
		</g>
	);
};

/* Bébé emmailloté avec bonnet. */
export const Bebe: React.FC<{x: number; y: number; echelle?: number; humeur?: Humeur; cligne?: boolean}> = ({x, y, echelle = 1, humeur = 'fache', cligne}) => (
	<g transform={`translate(${x},${y}) scale(${echelle})`}>
		<rect x={-110} y={-10} width={220} height={190} rx={90} fill="#8fc1ea" stroke={TRAIT} strokeWidth={SW} />
		<Tete humeur={humeur} cligne={cligne} cheveux={null} />
		<path d="M-92 -52 Q-96 -136 0 -138 Q96 -136 92 -52 Z" fill="#3f6fb5" stroke={TRAIT} strokeWidth={SW} />
		<rect x={-98} y={-72} width={196} height={30} rx={14} fill="#6d9de0" stroke={TRAIT} strokeWidth={SW} />
		<circle cx={0} cy={-146} r={22} fill="#f4f1ea" stroke={TRAIT} strokeWidth={6} />
		<g transform="translate(0,4)">
			<Sourcils humeur={humeur} />
		</g>
	</g>
);

/* Petite pancarte texte (46 CM, 6e B…). */
export const Pancarte: React.FC<{x: number; y: number; texte: string[]; echelle?: number; fond?: string; encre?: string; bord?: string}> = ({x, y, texte, echelle = 1, fond = '#fff', encre = TRAIT, bord = '#e86aa6'}) => (
	<g transform={`translate(${x},${y}) scale(${echelle})`}>
		<rect x={-130} y={-20 - texte.length * 50} width={260} height={40 + texte.length * 100} rx={24} fill={fond} stroke={bord} strokeWidth={14} />
		{texte.map((l, i) => (
			<text key={i} x={0} y={i * 100 - texte.length * 50 + 80} fontFamily="'Poppins', sans-serif" fontWeight={800} fontSize={92} fill={encre} textAnchor="middle">
				{l}
			</text>
		))}
	</g>
);
