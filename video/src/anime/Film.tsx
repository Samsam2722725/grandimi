import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, Easing, interpolate, Loop, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {Adulte, Ballon, Bebe, Clown, Cousin, Garcon, GarconProps, Humeur, Operateur, Pancarte, PEAU, TRAIT} from './Persos';
import {EcranListe, EcranMessage, EcranQuestion, EcranResultat, Telephone} from './Ecrans';

/* Film complet « garçon petit » : décors ChatGPT + personnages SVG animés, découpage de l'original. */
const FPS = 30;
export const FILM_DUREE = Math.round(114.7 * FPS);
const DIR = 'anime/garcon-petit/';

const lin = (t: number, a: number, b: number, v0: number, v1: number) =>
	interpolate(t, [a, b], [v0, v1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.ease)});
const pop = (t: number, a: number) => (t < a ? 0 : Math.min(1, Easing.out(Easing.back(2))(Math.min(1, (t - a) / 0.25))));
const clin = (t: number, d = 0) => ((t + d) * 10) % 37 < 1.2;

type Cam = [number, number, number]; // cx, cy, zoom (monde 1080 x 1920)
type Plan = {
	de: number;
	decor?: string;
	flou?: number;
	cam: [Cam, Cam];
	avant?: number; // y au-delà duquel le décor repasse devant les personnages
	sujets: (t: number) => React.ReactNode;
	devant?: (t: number) => React.ReactNode; // personnages devant le comptoir
	plein?: (t: number) => React.ReactNode; // dessin plein écran (pas de décor)
};

const G = 1700; // sol de la fête foraine
const CL = 330; // x du clown
const E8 = 0.62; // échelle garçon 8 ans
const ballon = (x: number, t: number, e = E8) => <Ballon x={x + 125 * e} y={G - 470 * e} t={t} fil={260 * e} />;

const garcon8 = (p: Partial<GarconProps> & {x: number; t: number}) => (
	<Garcon y={G} echelle={E8} cligne={clin(p.t)} tremble={p.t * 10} humeur="neutre" {...(p as GarconProps)} />
);

const Regle: React.FC<{x: number; y: number; l?: number}> = ({x, y, l = 260}) => (
	<g transform={`translate(${x},${y})`}>
		<rect x={0} y={-12} width={l} height={26} rx={5} fill="#f2c94c" stroke={TRAIT} strokeWidth={5} />
		{Array.from({length: Math.floor(l / 20)}, (_, i) => (
			<line key={i} x1={i * 20} y1={-12} x2={i * 20} y2={i % 2 ? -2 : 4} stroke={TRAIT} strokeWidth={3} />
		))}
	</g>
);

const Poche: React.FC<{contenu: 'ticket' | 'carte'; p: number}> = ({contenu, p}) => (
	<g>
		<rect x={0} y={0} width={1080} height={1920} fill="#4f9a55" />
		{Array.from({length: 30}, (_, i) => (
			<line key={i} x1={i * 40} y1={0} x2={i * 40 - 200} y2={1920} stroke="#5aa860" strokeWidth={6} />
		))}
		<g transform={`translate(540,${1250 - 330 * p})`}>
			{contenu === 'ticket' ? (
				<g transform="rotate(-6)">
					<rect x={-230} y={-110} width={460} height={220} rx={24} fill="#f7d34a" stroke={TRAIT} strokeWidth={8} />
					<line x1={130} y1={-110} x2={130} y2={110} stroke={TRAIT} strokeWidth={5} strokeDasharray="14 10" />
					<circle cx={180} cy={0} r={24} fill="#e86aa6" stroke={TRAIT} strokeWidth={5} />
					<text x={-50} y={-14} fontFamily="'Poppins'" fontWeight={800} fontSize={62} fill="#e3262f" textAnchor="middle">
						MOINS DE
					</text>
					<text x={-50} y={62} fontFamily="'Poppins'" fontWeight={800} fontSize={62} fill="#2b4fa8" textAnchor="middle">
						14 ANS
					</text>
				</g>
			) : (
				<CarteId />
			)}
		</g>
		<path d="M200 1150 L880 1150 L860 1560 Q540 1640 220 1560 Z" fill="#478c4d" stroke={TRAIT} strokeWidth={10} />
		<path d="M230 1180 L850 1180 L832 1530 Q540 1600 248 1530 Z" fill="none" stroke="#9fd39f" strokeWidth={6} strokeDasharray="20 14" />
	</g>
);

const CarteId: React.FC = () => (
	<g>
		<rect x={-230} y={-140} width={460} height={290} rx={24} fill="#e8f1ff" stroke={TRAIT} strokeWidth={8} />
		<rect x={-230} y={-140} width={460} height={60} rx={24} fill="#3f6fb5" />
		<text x={0} y={-98} fontFamily="'Poppins'" fontWeight={800} fontSize={34} fill="#fff" textAnchor="middle">
			CARTE D'IDENTITÉ
		</text>
		<rect x={-200} y={-60} width={140} height={170} rx={14} fill="#f3c9a1" stroke={TRAIT} strokeWidth={5} />
		<circle cx={-130} cy={0} r={40} fill="#7a4a26" />
		{[-40, 10, 60].map((y, i) => (
			<rect key={i} x={-30} y={y} width={220 - i * 40} height={22} rx={11} fill="#b9c9e6" />
		))}
	</g>
);

const Popcorn: React.FC<{x: number; y: number; e?: number}> = ({x, y, e = 1}) => (
	<g transform={`translate(${x},${y}) scale(${e})`}>
		{[-50, -15, 20, 50, -30, 5, 35].map((px, i) => (
			<circle key={i} cx={px} cy={i < 4 ? -95 : -125} r={30} fill="#fff6d8" stroke={TRAIT} strokeWidth={5} />
		))}
		<path d="M-80 -90 L80 -90 L60 90 L-60 90 Z" fill="#fff" stroke={TRAIT} strokeWidth={7} />
		{[-50, -10, 30].map((px, i) => (
			<path key={i} d={`M${px} -90 L${px + 20} -90 L${px + 15} 90 L${px - 5} 90 Z`} fill="#e3262f" />
		))}
	</g>
);

const Cadre: React.FC<{front: boolean}> = ({front}) => {
	const tetes = [0, 1, 2, 3, 4];
	const couleurs = ['#7a4a26', '#e9c15a', '#2b2b2b', '#a0522d', '#e9c15a'];
	return (
		<g>
			<rect x={-360} y={-260} width={720} height={520} rx={18} fill="#c8894a" stroke={TRAIT} strokeWidth={10} />
			<rect x={-320} y={-220} width={640} height={440} fill="#bfe3f5" stroke={TRAIT} strokeWidth={6} />
			{[0, 1].map((r) =>
				tetes.map((i) => (
					<g key={`${r}${i}`} transform={`translate(${-240 + i * 120},${-60 + r * 170})`}>
						<rect x={-50} y={40} width={100} height={110} rx={30} fill={['#5fb563', '#f08a3c', '#3f6fb5', '#e86aa6', '#f2c94c'][(i + r) % 5]} stroke={TRAIT} strokeWidth={5} />
						<circle cx={0} cy={0} r={46} fill="#f3c9a1" stroke={TRAIT} strokeWidth={5} />
						<path d="M-46 -6 Q-46 -54 0 -54 Q46 -54 46 -6 Q20 -30 -46 -6 Z" fill={couleurs[(i + r * 2) % 5]} stroke={TRAIT} strokeWidth={5} />
						<circle cx={-15} cy={6} r={6} fill={TRAIT} />
						<circle cx={15} cy={6} r={6} fill={TRAIT} />
						<path d="M-14 22 Q0 32 14 22" stroke={TRAIT} strokeWidth={4} fill="none" />
					</g>
				)),
			)}
			{front && (
				<g transform="translate(-180,-112)">
					<path d="M-26 0 Q-26 -26 0 -26 Q26 -26 26 0 Z" fill="#f3c9a1" stroke={TRAIT} strokeWidth={5} />
					<path d="M-26 -6 Q-20 -30 0 -30 Q20 -30 26 -10 Q0 -20 -26 -6 Z" fill="#7a4a26" stroke={TRAIT} strokeWidth={4} />
				</g>
			)}
		</g>
	);
};

const BebeGrosPlan: React.FC<{t: number; ouvre: number}> = ({t, ouvre}) => (
	<g>
		<rect x={70} y={980} width={940} height={760} rx={110} fill="#dff1fa" opacity={0.55} stroke={TRAIT} strokeWidth={8} />
		<Bebe x={540} y={640} echelle={2.6} humeur={t < ouvre ? 'neutre' : 'fache'} cligne={t < ouvre} />
		<rect x={40} y={960} width={1000} height={70} rx={30} fill="#eef8fc" opacity={0.8} stroke={TRAIT} strokeWidth={8} />
		<rect x={120} y={1760} width={840} height={40} rx={14} fill="#cfd8de" stroke={TRAIT} strokeWidth={6} />
		<rect x={170} y={1800} width={30} height={200} fill="#cfd8de" stroke={TRAIT} strokeWidth={6} />
		<rect x={880} y={1800} width={30} height={200} fill="#cfd8de" stroke={TRAIT} strokeWidth={6} />
		<Pancarte x={540} y={1060} texte={['46', 'CM']} echelle={1.15} />
		<path d="M760 1080 L1180 1060" stroke={TRAIT} strokeWidth={84} strokeLinecap="round" />
		<path d="M760 1080 L1180 1060" stroke="#7fb6e6" strokeWidth={70} strokeLinecap="round" />
		<ellipse cx={720} cy={1080} rx={50} ry={44} fill={PEAU} stroke={TRAIT} strokeWidth={7} />
	</g>
);

const Vent: React.FC<{t: number}> = ({t}) => (
	<g stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={0.8}>
		{[0, 1, 2, 3, 4, 5].map((i) => {
			const y = ((i * 330 + t * 2400) % 2100) - 100;
			return <line key={i} x1={80 + (i % 3) * 400} y1={y} x2={80 + (i % 3) * 400} y2={y + 180} />;
		})}
	</g>
);

const operateur = (x: number, brasD = 15, pas = 0, humeur: Humeur = 'neutre') => <Operateur x={x} y={G} echelle={0.58} brasD={brasD} pas={pas} humeur={humeur} />;

const PLANS: Plan[] = [
	// 1. gros plan : bébé dans le berceau transparent, main qui tend « 46 CM », yeux qui s'ouvrent fâchés
	{
		de: 0,
		decor: 'D01-maternite',
		flou: 14,
		cam: [
			[540, 960, 1],
			[540, 960, 1.04],
		],
		sujets: (t) => <BebeGrosPlan t={t} ouvre={0.6} />,
	},
	// 2. photo de famille autour du chariot
	{
		de: 1.3,
		decor: 'D01-maternite',
		cam: [
			[540, 1180, 1.25],
			[540, 1180, 1.3],
		],
		sujets: (t) => (
			<g>
				<Adulte x={240} y={1820} echelle={0.62} coiffure="gris" haut="#f2b8c6" humeur="content" cligne={clin(t, 3)} />
				<Adulte x={470} y={1840} echelle={0.7} coiffure="chignon" haut="#9ccbe8" bas="#9ccbe8" humeur="content" cligne={clin(t, 5)} />
				<Adulte x={760} y={1850} echelle={0.78} coiffure="court" cheveuxC="#8a5a2b" haut="#5fb563" moustache humeur="content" cligne={clin(t, 7)} />
				<g transform="translate(560,1560)">
					<rect x={-150} y={0} width={300} height={130} rx={18} fill="#eaf6fb" stroke={TRAIT} strokeWidth={7} opacity={0.95} />
					<line x1={-130} y1={130} x2={-130} y2={240} stroke={TRAIT} strokeWidth={8} />
					<line x1={130} y1={130} x2={130} y2={240} stroke={TRAIT} strokeWidth={8} />
					<rect x={-150} y={200} width={300} height={16} fill="#c9d6de" stroke={TRAIT} strokeWidth={5} />
					<circle cx={-130} cy={262} r={18} fill="#555" />
					<circle cx={130} cy={262} r={18} fill="#555" />
				</g>
				<Bebe x={560} y={1530} echelle={0.5} humeur="fache" />
				<Pancarte x={560} y={1640} texte={['46', 'CM']} echelle={0.42} />
			</g>
		),
	},
	// 3. retour gros plan bébé fâché
	{
		de: 1.8,
		decor: 'D01-maternite',
		flou: 14,
		cam: [
			[540, 960, 1.04],
			[540, 960, 1.08],
		],
		sujets: (t) => <BebeGrosPlan t={t} ouvre={0} />,
	},
	// 4. sur la toise : une main descend la règle « 46 CM », deux fois
	{
		de: 2.7,
		decor: 'D01-maternite',
		cam: [
			[560, 680, 1.5],
			[560, 680, 1.55],
		],
		sujets: (t) => {
			const h = t < 3.4 ? lin(t, 2.8, 3.3, 380, 0) : t < 3.75 ? lin(t, 3.45, 3.6, 0, 140) : lin(t, 3.75, 3.9, 140, 0);
			return (
				<g>
					<rect x={0} y={860} width={1080} height={400} fill="#9fd3ea" stroke={TRAIT} strokeWidth={8} />
					<rect x={60} y={900} width={420} height={330} rx={14} fill="#bfe4f3" stroke={TRAIT} strokeWidth={6} />
					<rect x={600} y={900} width={420} height={330} rx={14} fill="#bfe4f3" stroke={TRAIT} strokeWidth={6} />
					<rect x={0} y={800} width={1080} height={70} fill="#f6f1e4" stroke={TRAIT} strokeWidth={6} />
					{Array.from({length: 27}, (_, i) => (
						<line key={i} x1={20 + i * 40} y1={800} x2={20 + i * 40} y2={i % 2 ? 818 : 830} stroke={TRAIT} strokeWidth={4} />
					))}
					<g transform="translate(400,685) rotate(-90)">
						<Bebe x={0} y={0} echelle={1.05} humeur="fache" cligne={clin(t)} />
					</g>
					<g transform={`translate(0,${-h})`}>
						<rect x={636} y={420} width={22} height={380} fill="#d9d9d9" stroke={TRAIT} strokeWidth={5} />
						<g transform="translate(700,470)">
							<rect x={-110} y={-50} width={220} height={90} rx={14} fill="#fff" stroke="#2b4fa8" strokeWidth={10} />
							<text x={0} y={22} fontFamily="'Poppins'" fontWeight={800} fontSize={58} fill="#2b4fa8" textAnchor="middle">
								46 CM
							</text>
						</g>
						<path d="M760 420 L1100 120" stroke={TRAIT} strokeWidth={84} strokeLinecap="round" />
						<path d="M760 420 L1100 120" stroke="#7fb6e6" strokeWidth={70} strokeLinecap="round" />
						<circle cx={740} cy={436} r={40} fill={PEAU} stroke={TRAIT} strokeWidth={7} />
					</g>
				</g>
			);
		},
	},
	// 5. la sage-femme penchée, bouche en « o »
	{
		de: 4.2,
		decor: 'D01-maternite',
		flou: 10,
		cam: [
			[540, 960, 1],
			[540, 940, 1.06],
		],
		sujets: (t) => (
			<g>
				<g transform="rotate(12 540 1700)">
					<Adulte x={520} y={1880} echelle={1.55} coiffure="chignon" haut="#7fc6d6" bas="#7fc6d6" humeur={t > 4.4 ? 'surpris' : 'determine'} regard={0.5} cligne={clin(t, 2)} brasD={-60} brasG={-20} />
				</g>
				<rect x={0} y={1350} width={1080} height={600} fill="#9fd3ea" stroke={TRAIT} strokeWidth={8} />
				<rect x={80} y={1420} width={400} height={420} rx={14} fill="#bfe4f3" stroke={TRAIT} strokeWidth={6} />
				<rect x={600} y={1420} width={400} height={420} rx={14} fill="#bfe4f3" stroke={TRAIT} strokeWidth={6} />
				<rect x={0} y={1300} width={1080} height={60} fill="#f6f1e4" stroke={TRAIT} strokeWidth={6} />
				<g transform="translate(330,1150) rotate(-90)">
					<Bebe x={0} y={0} echelle={0.9} humeur="fache" />
				</g>
				<g transform="translate(760,1140)">
					<rect x={-100} y={-44} width={200} height={80} rx={12} fill="#fff" stroke="#2b4fa8" strokeWidth={9} />
					<text x={0} y={18} fontFamily="'Poppins'" fontWeight={800} fontSize={50} fill="#2b4fa8" textAnchor="middle">
						46 CM
					</text>
				</g>
			</g>
		),
	},
	// 4. fête foraine, plan large
	{
		de: 5.5,
		decor: 'D02-fete-foraine',
		cam: [
			[540, 1300, 1.05],
			[540, 1300, 1.12],
		],
		sujets: (t) => (
			<g>
				<Clown x={CL} y={G} echelle={0.55} />
				{garcon8({x: 610, t, humeur: 'neutre', regard: -1})}
				<Cousin x={820} y={G} echelle={E8} humeur="content" cligne={clin(t, 2)} brasD={-30} />
				{ballon(820, t)}
			</g>
		),
	},
	// 5. clown + garçon, puis serré sur la main au-dessus de la tête
	{
		de: 7.1,
		decor: 'D02-fete-foraine',
		flou: 0,
		cam: [
			[470, 1380, 1.6],
			[500, 1300, 2.3],
		],
		sujets: (t) => (
			<g>
				<Clown x={CL} y={G} echelle={0.55} />
				{garcon8({x: 520, t, humeur: 'neutre', regard: t > 8.4 ? 0 : -1})}
			</g>
		),
	},
	// 6. pancarte
	{
		de: 9.5,
		decor: 'D02-fete-foraine',
		cam: [
			[CL, 1430, 2.3],
			[CL, 1420, 2.55],
		],
		sujets: () => <Clown x={CL} y={G} echelle={0.55} />,
	},
	// 7. il se colle contre lui
	{
		de: 12.4,
		decor: 'D02-fete-foraine',
		cam: [
			[480, 1380, 1.6],
			[480, 1380, 1.65],
		],
		sujets: (t) => (
			<g>
				<Clown x={CL} y={G} echelle={0.55} />
				{garcon8({x: lin(t, 12.5, 13.3, 640, 520), t, pas: t < 13.3 ? t * 14 : 0, humeur: 'determine'})}
			</g>
		),
	},
	// 8. l'opérateur arrive et pose la règle
	{
		de: 13.5,
		decor: 'D02-fete-foraine',
		cam: [
			[600, 1330, 1.25],
			[600, 1330, 1.3],
		],
		sujets: (t) => {
			const ox = lin(t, 13.5, 14.5, 1250, 760);
			const r = lin(t, 14.6, 15.3, 0, 1);
			return (
				<g>
					<Clown x={CL} y={G} echelle={0.55} />
					{garcon8({x: 520, t, humeur: 'determine', regard: 1})}
					{operateur(ox, 15 + 60 * r, t < 14.5 ? t * 12 : 0)}
					{r > 0.5 && <Regle x={430} y={G - 552 * E8 - 14 - (1 - r) * 120} />}
				</g>
			);
		},
	},
	// 9. gros plan : règle sur la tête, « il te manque 2 centimètres »
	{
		de: 15.9,
		decor: 'D02-fete-foraine',
		flou: 10,
		cam: [
			[520, 1330, 2.4],
			[520, 1320, 2.6],
		],
		sujets: (t) => (
			<g>
				<Clown x={CL} y={G} echelle={0.55} />
				{garcon8({x: 520, t, humeur: t > 17.6 ? 'fache' : t > 16.6 ? 'triste' : 'neutre', regard: t < 16.6 ? 1 : 0})}
				<Regle x={430} y={G - 552 * E8 - 26} />
			</g>
		),
	},
	// 10. le cousin passe sans problème, le garçon garde le ballon
	{
		de: 18.1,
		decor: 'D02-fete-foraine',
		cam: [
			[540, 1340, 1.15],
			[540, 1340, 1.2],
		],
		sujets: (t) => {
			const cx = lin(t, 18.3, 20.2, 820, 120);
			return (
				<g>
					<Clown x={CL} y={G} echelle={0.55} />
					{operateur(900, 15, 0, 'content')}
					{garcon8({x: 640, t, humeur: 'fache', regard: -1, brasD: -30})}
					{ballon(640, t)}
					<Cousin x={cx} y={G} echelle={E8} pas={t * 13} humeur="content" cligne={clin(t, 2)} />
				</g>
			);
		},
	},
	// 11. il boude avec le ballon pendant les 3 tours
	{
		de: 20.2,
		decor: 'D02-fete-foraine',
		flou: 6,
		cam: [
			[560, 1300, 1.8],
			[560, 1290, 1.9],
		],
		sujets: (t) => (
			<g>
				{garcon8({x: 560, t, humeur: 'fache', regard: 1, brasD: -30})}
				{ballon(560, t)}
			</g>
		),
	},
	// 12. l'été d'après : il arrive avec un plan
	{
		de: 22.6,
		decor: 'D02-fete-foraine',
		cam: [
			[470, 1380, 1.6],
			[490, 1360, 1.75],
		],
		sujets: (t) => (
			<g>
				<Clown x={CL} y={G} echelle={0.55} />
				{garcon8({x: 540, t, humeur: t > 24.1 ? 'determine' : 'fache', regard: -1})}
			</g>
		),
	},
	// 13. cuisine : la mère fait la crête au gel
	{
		de: 24.7,
		decor: 'D04-cuisine',
		avant: 1300,
		cam: [
			[540, 1180, 1.25],
			[540, 1150, 1.35],
		],
		sujets: (t) => (
			<g>
				<Adulte x={700} y={1750} echelle={1.05} coiffure="chignon" haut="#f08a3c" humeur="content" brasG={lin(t, 25.4, 25.8, 8, 150) + Math.sin(t * 16) * (t > 25.8 ? 12 : 0)} brasD={-8} cligne={clin(t, 4)} regard={-1} />
				<Garcon x={480} y={1650} echelle={1.15} humeur={t > 27 ? 'content' : 'neutre'} cligne={clin(t)} crete={lin(t, 25.9, 27.3, 0, 1)} />
				<g transform={`translate(260,1240) scale(${pop(t, 27.6)})`}>
					<rect x={-70} y={-60} width={140} height={110} rx={20} fill="#9fd8f0" stroke={TRAIT} strokeWidth={7} />
					<rect x={-78} y={-86} width={156} height={34} rx={10} fill="#3f6fb5" stroke={TRAIT} strokeWidth={7} />
					<rect x={-70} y={-10} width={140} height={60} rx={14} fill="#6fc0e6" opacity={0.7} />
				</g>
			</g>
		),
	},
	// 14. la règle touche la crête, il monte
	{
		de: 29.0,
		decor: 'D02-fete-foraine',
		cam: [
			[560, 1300, 1.3],
			[560, 1300, 1.36],
		],
		sujets: (t) => (
			<g>
				<Clown x={CL} y={G} echelle={0.55} />
				{garcon8({x: 520, t, humeur: t > 31.6 ? 'content' : 'determine', crete: 1, regard: 1})}
				{operateur(780, t > 30.8 && t < 31.8 ? 60 + Math.sin(t * 10) * 20 : 75, 0, t > 30.8 ? 'surpris' : 'neutre')}
				{t < 30.8 && <Regle x={430} y={G - 552 * E8 - 175} />}
			</g>
		),
	},
	// 15. wagon : première descente, la crête s'écrase
	{
		de: 32.6,
		decor: 'D03-wagon-grand8',
		avant: 1000,
		cam: [
			[540, 1050, 1.1],
			[540, 1100, 1.35],
		],
		sujets: (t) => {
			const sh = t > 33.3 ? Math.sin(t * 60) * 8 : 0;
			return (
				<g transform={`translate(${sh},${sh * 0.6})`}>
					<Garcon x={540} y={1450} echelle={1.3} humeur={t > 34.4 ? 'surpris' : t > 33.3 ? 'surpris' : 'content'} cligne={t > 34.6 && t < 34.9} crete={t > 34.4 ? lin(t, 34.4, 34.7, 1, 0.12) : 1} brasG={150} brasD={-150} />
					{t > 33.3 && <Vent t={t} />}
				</g>
			);
		},
	},
	// 16. il sort, gel qui coule, mais il est monté
	{
		de: 35.4,
		decor: 'D02-fete-foraine',
		flou: 9,
		cam: [
			[540, 1000, 1],
			[540, 980, 1.06],
		],
		sujets: (t) => (
			<Garcon x={540} y={2350} echelle={1.75} humeur={t > 37.8 ? 'content' : 'surpris'} cligne={clin(t)} crete={0.12} gel={lin(t, 36.6, 37.8, 0, 1)} pas={t < 36.4 ? t * 10 : 0} />
		),
	},
	// 17. collège : tous les potes grandissent sauf lui
	{
		de: 38.6,
		decor: 'D05-cour-ecole',
		cam: [
			[540, 1300, 1.05],
			[540, 1300, 1.1],
		],
		sujets: (t) => {
			const g = lin(t, 39.4, 40.2, 0.62, 0.8);
			return (
				<g>
					<Garcon x={200} y={1720} echelle={g} maillot="#f08a3c" cheveuxC="#e9c15a" humeur="content" cligne={clin(t, 1)} />
					<Garcon x={380} y={1720} echelle={g} maillot="#3f6fb5" cheveuxC="#2b2b2b" humeur="content" cligne={clin(t, 2)} />
					<Garcon x={720} y={1720} echelle={g} maillot="#e86aa6" cheveuxC="#a0522d" humeur="content" cligne={clin(t, 3)} />
					<Garcon x={900} y={1720} echelle={g} maillot="#f2c94c" cheveuxC="#7a4a26" humeur="content" cligne={clin(t, 4)} />
					<Garcon x={550} y={1760} echelle={0.62} sweat humeur={t > 40.3 ? 'fache' : 'neutre'} cligne={clin(t)} regard={Math.sin(t * 2)} />
				</g>
			);
		},
	},
	// 18. photo de classe : devant, assis par terre, à côté de l'ardoise
	{
		de: 40.8,
		decor: 'D05-cour-ecole',
		cam: [
			[540, 1350, 1.1],
			[540, 1350, 1.15],
		],
		sujets: (t) => {
			const zoom = t > 43.6;
			return (
				<g>
					{[200, 380, 720, 900].map((x, i) => (
						<Garcon key={x} x={x} y={1640} echelle={0.8} maillot={['#f08a3c', '#3f6fb5', '#e86aa6', '#f2c94c'][i]} cheveuxC={['#e9c15a', '#2b2b2b', '#a0522d', '#7a4a26'][i]} humeur="content" cligne={clin(t, i)} />
					))}
					<Garcon x={540} y={1820} echelle={0.62} sweat assis={t > 42.4} humeur="fache" cligne={clin(t)} />
					<g transform={`translate(${zoom ? 760 : 760},1800) scale(${pop(t, 43.6) * 0.8})`}>
						<rect x={-120} y={-90} width={240} height={160} rx={14} fill="#3d5a47" stroke="#8a5a2b" strokeWidth={16} />
						<text x={0} y={22} fontFamily="'Poppins'" fontWeight={800} fontSize={70} fill="#fff" textAnchor="middle">
							6e B
						</text>
					</g>
				</g>
			);
		},
	},
	// 19. en quatrième : derrière, on ne voit qu'un bout de front
	{
		de: 44.9,
		decor: 'D05-cour-ecole',
		cam: [
			[540, 1250, 1.3],
			[540, 1230, 1.4],
		],
		sujets: (t) => (
			<g>
				<Garcon x={525} y={1770 - lin(t, 45.6, 46.5, 0, 30)} echelle={0.66} sweat humeur="determine" cligne={clin(t)} />
				{[250, 430, 620, 800].map((x, i) => (
					<Garcon key={x} x={x} y={1760} echelle={0.92} maillot={['#f08a3c', '#3f6fb5', '#e86aa6', '#f2c94c'][i]} cheveuxC={['#e9c15a', '#2b2b2b', '#a0522d', '#7a4a26'][i]} humeur="content" cligne={clin(t, i)} />
				))}
			</g>
		),
	},
	// 20. la photo encadrée, le bout de front
	{
		de: 47.7,
		decor: 'D06-salon',
		flou: 12,
		cam: [
			[540, 960, 1],
			[lin(0, 0, 1, 0, 0) + 540, 960, 1],
		],
		sujets: (t) => {
			const z = lin(t, 50.0, 50.7, 1.2, 2.6);
			const dx = lin(t, 50.0, 50.7, 0, 180);
			const dy = lin(t, 50.0, 50.7, 0, 112);
			return (
				<g transform={`translate(540,960) scale(${z}) translate(${dx},${dy})`}>
					<Cadre front />
				</g>
			);
		},
	},
	// 21. la mère montre le cadre à mamie
	{
		de: 51.0,
		decor: 'D06-salon',
		cam: [
			[540, 1150, 1.2],
			[540, 1150, 1.26],
		],
		sujets: (t) => (
			<g>
				<g transform="translate(540,760) scale(0.45)">
					<Cadre front />
				</g>
				<Adulte x={330} y={1900} echelle={0.72} coiffure="chignon" haut="#f08a3c" humeur="content" cligne={clin(t, 4)} brasD={lin(t, 52.6, 53.0, -8, -150)} regard={1} />
				<Adulte x={800} y={1900} echelle={0.66} coiffure="gris" haut="#9b7bc8" lunettes humeur={t > 53.6 ? 'determine' : 'neutre'} cligne={clin(t, 7)} regard={-1} />
			</g>
		),
	},
	// 22. 16 ans : la fille accepte le cinéma
	{
		de: 54.7,
		decor: 'D07-rue-cinema',
		cam: [
			[540, 1350, 1.15],
			[lin(0, 0, 1, 0, 0) + 500, 1300, 1.3],
		],
		sujets: (t) => (
			<g>
				<Garcon x={400} y={1840} echelle={0.75} sweat humeur={t > 56.5 ? 'content' : 'neutre'} cligne={clin(t)} regard={1} />
				<Adulte x={680} y={1840} echelle={0.66} coiffure="long" cheveuxC="#6b3f22" haut="#f4ece0" bas="#7d9cc8" humeur={t > 56.4 ? 'content' : 'neutre'} cligne={clin(t, 5)} regard={-1} />
			</g>
		),
	},
	// 23. caisse du cinéma : « un plein tarif et un moins de 14 ans ? »
	{
		de: 58.4,
		decor: 'D08-caisse-cinema',
		avant: 990,
		cam: [
			[540, 1250, 1.05],
			[540, 1250, 1.1],
		],
		sujets: (t) => (
			<g>
				<Adulte x={540} y={1130} echelle={0.42} coiffure="gris" haut="#d9413a" lunettes humeur={t > 61.8 ? 'determine' : 'neutre'} cligne={clin(t, 6)} regard={-1} />
			</g>
		),
			devant: (t) => (
			<g>
				<Garcon x={330} y={1880} echelle={0.75} sweat humeur={t > 62.1 ? 'fache' : 'neutre'} cligne={clin(t)} regard={1} />
				<Adulte x={800} y={1880} echelle={0.66} coiffure="long" haut="#f4ece0" bas="#7d9cc8" humeur={t > 63.3 ? 'content' : 'neutre'} cligne={clin(t, 5)} regard={-1} />
			</g>
		),
	},
	// 24. ticket « moins de 14 ans » dans la poche
	{
		de: 64.6,
		cam: [
			[540, 960, 1],
			[540, 960, 1.05],
		],
		sujets: () => null,
		plein: (t) => <Poche contenu="ticket" p={lin(t, 64.8, 65.8, 0, 1) - lin(t, 66.5, 66.9, 0, 0.6)} />,
	},
	// 25. salle : elle lui tend le pop-corn comme à son petit frère
	{
		de: 67.1,
		decor: 'D09-salle-cinema',
		cam: [
			[540, 1250, 1.2],
			[540, 1250, 1.28],
		],
		sujets: (t) => (
			<g>
				<Garcon x={400} y={1700} echelle={0.72} sweat assis humeur="fache" cligne={clin(t)} />
				<Adulte x={700} y={1950} echelle={0.6} coiffure="long" haut="#f4ece0" bas="#7d9cc8" humeur="content" brasG={lin(t, 67.8, 68.3, 8, 70)} cligne={clin(t, 5)} regard={-1} />
				<Popcorn x={lin(t, 67.8, 68.3, 690, 560)} y={1320} e={0.7} />
			</g>
		),
	},
	// 26. la carte d'identité
	{
		de: 69.6,
		decor: 'D11-chambre-nuit',
		flou: 12,
		cam: [
			[540, 960, 1],
			[540, 940, 1.08],
		],
		sujets: (t) => (
			<g>
				<Garcon x={540} y={2150} echelle={1.85} sweat humeur="determine" cligne={clin(t)} brasG={-20} brasD={20} />
				<g transform={`translate(540,${lin(t, 70.6, 71.2, 2100, 1500)}) scale(1.1)`}>
					<CarteId />
				</g>
			</g>
		),
	},
	// 27. au cinéma, au bowling…
	{
		de: 73.3,
		decor: 'D08-caisse-cinema',
		avant: 990,
		cam: [
			[540, 1250, 1.1],
			[540, 1250, 1.15],
		],
		sujets: (t) => (
			<g>
				<Adulte x={540} y={1130} echelle={0.42} coiffure="gris" haut="#d9413a" lunettes humeur="surpris" cligne={clin(t, 6)} />
			</g>
		),
			devant: (t) => (
			<g>
				<Garcon x={400} y={1880} echelle={0.75} sweat humeur="determine" cligne={clin(t)} brasD={-120} />
				<g transform="translate(560,1420) scale(0.4)">
					<CarteId />
				</g>
			</g>
		),
	},
	// 28. à la boulangerie, même quand personne ne demande rien
	{
		de: 75.1,
		decor: 'D10-boulangerie',
		avant: 960,
		cam: [
			[540, 1250, 1.1],
			[540, 1250, 1.16],
		],
		sujets: (t) => (
			<g>
				<Adulte x={700} y={1350} echelle={0.7} coiffure="toque" haut="#fff" moustache humeur={t > 76.5 ? 'surpris' : 'content'} cligne={clin(t, 6)} regard={-1} />
			</g>
		),
			devant: (t) => (
			<g>
				<Garcon x={330} y={1880} echelle={0.75} sweat humeur="determine" cligne={clin(t)} brasD={-120} regard={1} />
				<g transform="translate(500,1340) scale(0.4)">
					<CarteId />
				</g>
			</g>
		),
	},
	// 29. le soir, le lien de son pote
	{
		de: 77.7,
		decor: 'D11-chambre-nuit',
		flou: 10,
		cam: [
			[540, 960, 1],
			[540, 960, 1.05],
		],
		sujets: (t) => (
			<Telephone x={540} y={1000} echelle={1.4 * (0.9 + 0.1 * pop(t, 77.7))}>
				<EcranMessage p={lin(t, 78.7, 79.3, 0, 1)} />
			</Telephone>
		),
	},
	// 30. questions
	{
		de: 80.0,
		decor: 'D11-chambre-nuit',
		flou: 10,
		cam: [
			[540, 960, 1],
			[540, 960, 1.04],
		],
		sujets: (t) => (
			<Telephone x={540} y={1000} echelle={1.4}>
				<EcranQuestion p={lin(t, 80.6, 81.6, 0, 1)} />
			</Telephone>
		),
	},
	// 31. résultat : 1,62 m → 1,85 m
	{
		de: 82.3,
		decor: 'D11-chambre-nuit',
		flou: 10,
		cam: [
			[540, 960, 1],
			[540, 960, 1.1],
		],
		sujets: (t) => (
			<Telephone x={540} y={1000} echelle={1.4}>
				<EcranResultat p={lin(t, 82.6, 83.4, 0, 1)} revele={t > 85.0} />
			</Telephone>
		),
	},
	// 32. il relit trois fois
	{
		de: 86.0,
		decor: 'D11-chambre-nuit',
		flou: 10,
		cam: [
			[540, 960, 1],
			[540, 940, 1.1],
		],
		sujets: (t) => <Garcon x={540} y={2050} echelle={1.85} sweat humeur={t > 87.1 ? 'content' : 'surpris'} cligne={false} regard={Math.sin(t * 9) * 0.8} />,
	},
	// 33. ce qui te freine
	{
		de: 89.1,
		decor: 'D11-chambre-nuit',
		flou: 10,
		cam: [
			[540, 960, 1],
			[540, 960, 1.05],
		],
		sujets: (t) => (
			<Telephone x={540} y={1000} echelle={1.4}>
				<EcranListe titre="Ce qui te freine" items={['Sommeil', 'Alimentation', 'Posture', 'Activité']} n={t < 89.8 ? 0 : 1 + Math.floor((t - 89.8) / 0.9)} bon={false} />
			</Telephone>
		),
	},
	// 34. le plan
	{
		de: 94.3,
		decor: 'D12-chambre-matin',
		flou: 10,
		cam: [
			[540, 960, 1],
			[540, 960, 1.05],
		],
		sujets: (t) => (
			<Telephone x={540} y={1000} echelle={1.4}>
				<EcranListe titre="Ton plan" items={['Routine', 'Étirements', 'Nutrition', 'Sommeil']} n={t < 94.8 ? 0 : 1 + Math.floor((t - 94.8) / 0.35)} bon />
			</Telephone>
		),
	},
	// 35. jean trop court
	{
		de: 96.8,
		decor: 'D12-chambre-matin',
		cam: [
			[540, 1300, 1.1],
			[540, 1640, 1.9],
		],
		sujets: (t) => (
			<g>
				<Adulte x={800} y={1900} echelle={0.72} coiffure="chignon" haut="#f08a3c" humeur="content" cligne={clin(t, 4)} brasD={lin(t, 98.2, 98.5, -8, 60)} regard={-1} />
				<Garcon x={420} y={1880} echelle={0.8} sweat court humeur="surpris" cligne={clin(t)} regard={1} />
			</g>
		),
	},
	// 36. un an plus tard, +8 cm
	{
		de: 99.3,
		decor: 'D12-chambre-matin',
		cam: [
			[540, 1250, 1.15],
			[540, 1230, 1.2],
		],
		sujets: (t) => {
			const e = lin(t, 99.9, 100.6, 0.8, 0.92);
			return (
				<g>
					<line x1={260} y1={1880 - 552 * 0.8} x2={820} y2={1880 - 552 * 0.8} stroke="#e3262f" strokeWidth={6} strokeDasharray="20 14" />
					<Garcon x={540} y={1880} echelle={e} sweat humeur="content" cligne={clin(t)} />
					{t > 100.3 && (
						<text x={700} y={1880 - 552 * e - 60} fontFamily="'Poppins'" fontWeight={800} fontSize={90 * pop(t, 100.3)} fill="#22c55e" stroke={TRAIT} strokeWidth={4} textAnchor="middle">
							+8 cm
						</text>
					)}
				</g>
			);
		},
	},
	// 37. 17 ans : c'est lui qui invite
	{
		de: 101.0,
		decor: 'D07-rue-cinema',
		cam: [
			[540, 1350, 1.15],
			[540, 1330, 1.22],
		],
		sujets: (t) => (
			<g>
				<Garcon x={400} y={1840} echelle={0.92} sweat humeur="content" cligne={clin(t)} regard={1} />
				<Adulte x={680} y={1840} echelle={0.62} coiffure="long" haut="#f4ece0" bas="#7d9cc8" humeur="content" cligne={clin(t, 5)} regard={-1} />
			</g>
		),
	},
	// 38. caisse : « deux plein tarif » sans lever les yeux
	{
		de: 103.7,
		decor: 'D08-caisse-cinema',
		avant: 990,
		cam: [
			[540, 1250, 1.05],
			[540, 1180, 1.3],
		],
		sujets: (t) => (
			<g>
				<Adulte x={540} y={1130} echelle={0.42} coiffure="gris" haut="#d9413a" lunettes humeur="neutre" cligne={t > 105.6} />
			</g>
		),
			devant: (t) => (
			<g>
				<Garcon x={330} y={1880} echelle={0.92} sweat humeur="content" cligne={clin(t)} regard={1} />
				<Adulte x={790} y={1880} echelle={0.62} coiffure="long" haut="#f4ece0" bas="#7d9cc8" humeur="content" cligne={clin(t, 5)} regard={-1} />
			</g>
		),
	},
	// 39. cette fois, c'est lui qui tend le pop-corn
	{
		de: 108.0,
		decor: 'D09-salle-cinema',
		cam: [
			[540, 1250, 1.2],
			[540, 1250, 1.28],
		],
		sujets: (t) => (
			<g>
				<Garcon x={380} y={1760} echelle={0.85} sweat assis humeur="content" cligne={clin(t)} regard={1} brasD={lin(t, 108.6, 109.4, -8, -70)} />
				<Adulte x={720} y={1950} echelle={0.6} coiffure="long" haut="#f4ece0" bas="#7d9cc8" humeur="content" cligne={clin(t, 5)} regard={-1} />
				<Popcorn x={lin(t, 108.6, 109.4, 440, 600)} y={1330} e={0.7} />
			</g>
		),
	},
	// 40. la carte reste dans la poche
	{
		de: 110.3,
		cam: [
			[540, 960, 1],
			[540, 960, 1.06],
		],
		sujets: () => null,
		plein: (t) => <Poche contenu="carte" p={lin(t, 110.3, 110.9, 0.6, 0.15)} />,
	},
	// 41. fin : le clown, « et toi, tu sais combien tu vas mesurer ? »
	{
		de: 112.3,
		decor: 'D02-fete-foraine',
		cam: [
			[CL, 1420, 1.9],
			[CL, 1420, 2.3],
		],
		sujets: () => <Clown x={CL} y={G} echelle={0.55} />,
	},
];

/* Bruitages : [temps, fichier, volume] — discrets, comme l'original. */
const SONS: [number, string, number][] = [
	[0.3, 'pop', 0.3],
	[3.8, 'pop', 0.25],
	[3.95, 'pop', 0.25],
	[5.5, 'whoosh', 0.18],
	[15.0, 'tick', 0.4],
	[24.7, 'whoosh', 0.18],
	[27.6, 'pop', 0.25],
	[32.6, 'whoosh', 0.18],
	[33.3, 'roulement', 0.25],
	[34.5, 'slam', 0.22],
	[38.6, 'whoosh', 0.18],
	[41.0, 'papier', 0.25],
	[43.6, 'pop', 0.25],
	[47.7, 'whoosh', 0.18],
	[54.7, 'whoosh', 0.18],
	[64.8, 'papier', 0.25],
	[67.1, 'whoosh', 0.15],
	[70.6, 'pop', 0.25],
	[77.7, 'whoosh', 0.18],
	[78.8, 'ding', 0.2],
	[79.3, 'pop', 0.25],
	[85.1, 'sparkle', 0.3],
	[96.8, 'whoosh', 0.18],
	[100.3, 'sparkle', 0.3],
	[101.0, 'whoosh', 0.15],
	[112.3, 'whoosh', 0.18],
];
const SONS_LISTE: [number, string, number][] = [
	...[89.8, 90.7, 91.6, 92.5].map((a) => [a, 'wrong', 0.15] as [number, string, number]),
	...[94.8, 95.15, 95.5, 95.85].map((a) => [a, 'tick', 0.4] as [number, string, number]),
];

const usePret = () => {
	const [h] = useState(() => delayRender('police + mots'));
	const [mots, setMots] = useState<[string, number][]>([]);
	const [parts, setParts] = useState<Parts>({});
	useEffect(() => {
		const f = new FontFace('Poppins', `url(${staticFile('fonts/poppins-latin-800-normal.woff2')})`, {weight: '800'});
		const f7 = new FontFace('Poppins', `url(${staticFile('fonts/poppins-latin-700-normal.woff2')})`, {weight: '700'});
		Promise.all([f.load(), f7.load(), fetch(staticFile(DIR + 'mots.json')).then((r) => r.json()), fetch(staticFile(DIR + 'parts/parts.json')).then((r) => r.json())])
			.then(([a, b, m, pj]) => {
				setParts(pj);
				document.fonts.add(a);
				document.fonts.add(b);
				setMots(m);
				continueRender(h);
			})
			.catch(cancelRender);
	}, [h]);
	return {mots, parts};
};

type Parts = Record<string, {f: string; x: number; y: number; w: number; h: number}[]>;

/* Sous-titres comme l'original : 1 ou 2 mots, blanc, ombre douce, au centre-bas. */
const blocs = (mots: [string, number][]) => {
	const out: {t: string; a: number}[] = [];
	for (let i = 0; i < mots.length; i++) {
		const [w, a] = mots[i];
		const court = w.replace(/[^\p{L}\p{N}]/gu, '').length <= 3 && !/[.,?!]$/.test(w);
		if (court && i + 1 < mots.length && mots[i + 1][1] - a < 0.45) {
			out.push({t: `${w} ${mots[i + 1][0]}`, a});
			i++;
		} else out.push({t: w, a});
	}
	return out;
};

/* Plans recopiés de l'original (images ChatGPT, même cadrage que l'original). [début, image] ; null = scène dessinée. */
/* [début, image, zoom final mesuré sur l'original (<1 = dézoom), centre x, centre y] */
const IMAGES: [number, string | null, number, number, number][] = [
	[0, '01_0.58', 1.021, 0.50, 0.47],
	[0.6, '03_2.65', 1.030, 0.50, 0.50],
	[1.3, '02_1.58', 1.030, 0.50, 0.50],
	[1.8, '03_2.65', 1.019, 0.36, 0.39],
	[2.7, '04_4.05', 1.031, 0.50, 0.45],
	[4.2, '04_fond', 1.026, 0.52, 0.51],
	[5.5, '05_6.38', 1.031, 0.53, 0.51],
	[7.1, '06_8.57', 1.038, 0.50, 0.51],
	[8.6, '07_9.6', 1.025, 0.49, 0.51],
	[9.5, '08_10.67', 1.030, 0.50, 0.50],
	[12.4, '09_12.58', 1.014, 0.48, 0.52],
	[13.5, '10_vide', 1.034, 0.50, 0.51],
	[14.6, '11_15.63', 1.030, 0.50, 0.50],
	[15.6, '11b', 1.030, 0.50, 0.50],
	[16.6, '12_17.77', 1.021, 0.50, 0.51],
	[18.1, '13_19.97', 1.029, 0.49, 0.51],
	[19.3, '14_vide', 1.032, 0.50, 0.52],
	[20.2, 'x_21.5', 1.041, 0.50, 0.51],
	[22.6, '15_24.6', 1.038, 0.50, 0.51],
	[23.6, '15b', 1.030, 0.50, 0.50],
	[24.7, '16a', 1.030, 0.50, 0.50],
	[26.4, '16b', 1.030, 0.50, 0.50],
	[29.0, '17', 1.030, 0.50, 0.50],
	[32.6, 'x_34.0', 1.030, 0.50, 0.50],
	[35.4, 'x_37.0', 1.036, 0.49, 0.51],
	[38.6, '18_38.75', 0.942, 0.50, 0.77],
	[40.8, '19_43.48', 1.030, 0.50, 0.50],
	[44.9, '20_45.6', 0.913, 0.50, 0.50],
	[47.7, '21_48.55', 1.030, 0.50, 0.50],
	[50.2, '22_50.85', 1.014, 0.51, 0.52],
	[51.0, '23_52.38', 1.043, 0.50, 0.51],
	[52.5, '24_54.17', 1.043, 0.50, 0.51],
	[54.7, '25_56.2', 0.805, 0.50, 0.51],
	[58.4, '26_58.57', 1.202, 0.43, 0.27],
	[60.9, '27_61.33', 1.026, 0.49, 0.52],
	[62.9, '28_63.9', 1.044, 0.51, 0.50],
	[64.6, '29_65.78', 0.949, 0.50, 0.76],
	[67.1, '30_68.72', 1.044, 0.50, 0.51],
	[69.6, 'x_69.8', 1.036, 0.51, 0.50],
	[71.8, 'x_72.6', 1.040, 0.50, 0.51],
	[73.3, '27_61.33', 1.038, 0.49, 0.51],
	[75.1, '31_74.55', 1.039, 0.55, 0.49],
	[77.7, 'n1_chambre_tel', 1.040, 0.50, 0.45],
	[79.9, 'n2_tel_gros_plan', 1.030, 0.50, 0.45],
	[96.8, 'n3_jean', 1.040, 0.55, 0.60],
	[99.3, 'n4_grand', 0.940, 0.50, 0.45],
	[101.0, 'n5_caisse17', 1.040, 0.50, 0.50],
	[108.0, 'n6_popcorn17', 1.040, 0.50, 0.50],
	[110.3, 'n5_caisse17', 1.060, 0.30, 0.75],
	[112.3, '08_10.67', 1.030, 0.50, 0.50],
];

export const Film: React.FC = () => {
	const {mots, parts} = usePret();
	const frame = useCurrentFrame();
	const t = frame / FPS;
	const idx = PLANS.findIndex((p, i) => t >= p.de && (i === PLANS.length - 1 || t < PLANS[i + 1].de));
	const plan = PLANS[Math.max(0, idx)];
	const fin = idx < PLANS.length - 1 ? PLANS[idx + 1].de : 114.7;
	const k = Easing.inOut(Easing.ease)(Math.min(1, (t - plan.de) / (fin - plan.de)));
	const [[x0, y0, s0], [x1, y1, s1]] = plan.cam;
	const s = Math.max(1, s0 + (s1 - s0) * k);
	const cx = Math.min(1080 - 540 / s, Math.max(540 / s, x0 + (x1 - x0) * k));
	const cy = Math.min(1920 - 960 / s, Math.max(960 / s, y0 + (y1 - y0) * k));
	const tr = `translate(540,960) scale(${s}) translate(${-cx},${-cy})`;
	const img = plan.decor ? staticFile(`${DIR}decors/${plan.decor}.png`) : null;

	const b = blocs(mots);
	const cur = b.filter((x) => x.a <= t).pop();
	const pc = cur ? Math.min(1, (t - cur.a) * 14) : 1;

	const ii = IMAGES.findIndex((p, i) => t >= p[0] && (i === IMAGES.length - 1 || t < IMAGES[i + 1][0]));
	const [deb, imgPlan] = IMAGES[ii];
	const finI = ii < IMAGES.length - 1 ? IMAGES[ii + 1][0] : 114.7;
	const kI = 1 - Math.pow(1 - Math.min(1, (t - deb) / (finI - deb)), 2);
	const [, , zFin, zcx, zcy] = IMAGES[ii];
	// zoom avant : 1 → zFin ; dézoom : 1/zFin → 1 (pas de bord noir)
	const zI = zFin >= 1 ? 1 + (zFin - 1) * kI : 1 / zFin + (1 - 1 / zFin) * kI;

	return (
		<AbsoluteFill style={{background: '#000'}}>
			<Audio src={staticFile(DIR + 'voix.wav')} />
			<Loop durationInFrames={Math.round(43.19 * FPS)}>
				<Audio src={staticFile('sfx/music.wav')} volume={0.06} />
			</Loop>
			{[...SONS, ...SONS_LISTE].map(([a, f, v], i) => (
				<Sequence key={i} from={Math.round(a * FPS)} durationInFrames={45}>
					<Audio src={staticFile(`sfx/${f}.wav`)} volume={v} />
				</Sequence>
			))}
			{imgPlan ? (
				<div style={{position: 'absolute', width: 1080, height: 1920, transform: `scale(${zI})`, transformOrigin: `${zcx * 100}% ${zcy * 100}%`}}>
					<img src={staticFile(`${DIR}plans/${imgPlan}.png`)} style={{position: 'absolute', width: 1080, height: 1920}} />
					{(() => {
						// éléments animés posés sur les décors vides : [plan, image, début, échelle, x, y, entrée dx, entrée dy, marche]
						const EL: [string, string, number, number, number, number, number, number, boolean][] = [
							['04_fond', '04_bras', 4.2, 1, 30, -30, -420, -260, false],
							['10_vide', '10_operateur', 13.5, 0.504, 518, 493, 520, 0, true],
							['14_vide', '14_cousin', 19.3, 0.795, 169, 226, 420, 0, true],
						];
						return EL.filter((e) => e[0] === imgPlan).map(([, f, d0, sc, x, y, dx, dy, marche]) => {
							const k = Math.min(1, Math.max(0, (t - d0) / (marche ? 0.55 : 0.35)));
							const e = 1 - Math.pow(1 - k, 3);
							const pas = marche && k < 1 ? -Math.abs(Math.sin((t - d0) * 14)) * 22 : 0;
							const rot = marche && k < 1 ? Math.sin((t - d0) * 14) * 2 : Math.sin((t - d0) * 3) * 0.8;
							const bob = !marche && k >= 1 ? Math.sin((t - d0) * 9) * 6 : 0;
							return (
								<img
									key={f}
									src={staticFile(`${DIR}plans/${f}.png`)}
									style={{position: 'absolute', left: x, top: y, width: 1080 * sc, height: 1920 * sc, transform: `translate(${dx * (1 - e)}px, ${dy * (1 - e) + pas + bob}px) rotate(${rot}deg)`, transformOrigin: '50% 95%'}}
								/>
							);
						});
					})()}
					{imgPlan === 'n2_tel_gros_plan' && (
						<svg viewBox="-226 -476 452 952" preserveAspectRatio="none" style={{position: 'absolute', left: 253, top: 357, width: 600, height: 1095, borderRadius: 40}}>
							<rect x={-226} y={-476} width={452} height={952} fill="#fff" />
							{t < 83.7 ? (
								<EcranQuestion p={(t - 79.9) / 3.8} />
							) : t < 89.1 ? (
								<EcranResultat p={(t - 83.7) / 1.4} revele={t > 85.1} />
							) : t < 94.3 ? (
								<EcranListe titre="Ce qui te freine" items={['', '', '']} n={Math.min(3, Math.floor((t - 89.6) * 2))} bon={false} />
							) : (
								<EcranListe titre="Ton plan" items={['', '', '']} n={Math.min(3, Math.floor((t - 94.8) * 2))} bon={true} />
							)}
						</svg>
					)}
					
				</div>
			) : (
			<>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', filter: plan.flou ? `blur(${plan.flou}px)` : undefined}}>
				<g transform={tr}>{img && <image href={img} x={0} y={0} width={1080} height={1920} preserveAspectRatio="none" />}</g>
			</svg>
			<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute'}}>
				{plan.plein ? (
					<g transform={`translate(540,960) scale(${s}) translate(-540,-960)`}>{plan.plein(t)}</g>
				) : (
					<g transform={tr}>
						{plan.sujets(t)}
						{img && plan.avant && (
							<g>
								<clipPath id={`avant${idx}`}>
									<rect x={0} y={plan.avant} width={1080} height={1920} />
								</clipPath>
								<image href={img} x={0} y={0} width={1080} height={1920} preserveAspectRatio="none" clipPath={`url(#avant${idx})`} />
							</g>
						)}
						{plan.devant?.(t)}
					</g>
				)}
			</svg>
			</>
			)}
			{cur && t - cur.a < 1.5 && (
				<div
					style={{
						position: 'absolute',
						top: 1175,
						width: '100%',
						textAlign: 'center',
						fontFamily: 'Poppins',
						fontWeight: 700,
						fontSize: 70,
						color: '#fff',
						letterSpacing: -0.5,
						textShadow: '0 0 6px rgba(0,0,0,.85), 0 3px 10px rgba(0,0,0,.6), 0 0 2px rgba(0,0,0,.9)',
						transform: `scale(${0.92 + 0.08 * pc})`,
					}}
				>
					{cur.t.replace(/[«»]/g, '')}
				</div>
			)}
		</AbsoluteFill>
	);
};
