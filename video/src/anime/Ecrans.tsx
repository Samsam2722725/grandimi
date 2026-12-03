import React from 'react';
import {TRAIT} from './Persos';

/* Téléphone et écrans Grandimi (provisoires, à remplacer par les vraies captures). */
const F = "'Poppins', sans-serif";
const VIOLET = '#6c3ce0';

export const Telephone: React.FC<{x: number; y: number; echelle?: number; children: React.ReactNode}> = ({x, y, echelle = 1, children}) => (
	<g transform={`translate(${x},${y}) scale(${echelle})`}>
		<rect x={-250} y={-500} width={500} height={1000} rx={70} fill="#1d1d24" stroke={TRAIT} strokeWidth={10} />
		<clipPath id="ecran">
			<rect x={-226} y={-476} width={452} height={952} rx={52} />
		</clipPath>
		<g clipPath="url(#ecran)">
			<rect x={-226} y={-476} width={452} height={952} fill="#fff" />
			{children}
		</g>
		<rect x={-60} y={-466} width={120} height={28} rx={14} fill="#1d1d24" />
	</g>
);

const Entete: React.FC<{titre: string}> = ({titre}) => (
	<g>
		<rect x={-226} y={-476} width={452} height={150} fill={VIOLET} />
		<text x={0} y={-370} fontFamily={F} fontWeight={800} fontSize={40} fill="#fff" textAnchor="middle">
			{titre}
		</text>
	</g>
);

export const EcranMessage: React.FC<{p: number}> = ({p}) => (
	<g>
		<rect x={-226} y={-476} width={452} height={130} fill="#f1f1f4" />
		<circle cx={-160} cy={-400} r={34} fill="#f08a3c" stroke={TRAIT} strokeWidth={4} />
		<text x={-110} y={-388} fontFamily={F} fontWeight={700} fontSize={34} fill="#222">
			Léo
		</text>
		{p > 0 && (
			<g transform={`scale(${Math.min(1, p * 1.4)})`} style={{transformOrigin: '-60px -200px'}}>
				<rect x={-200} y={-280} width={300} height={80} rx={36} fill="#e6e6ec" />
				<text x={-175} y={-228} fontFamily={F} fontWeight={600} fontSize={32} fill="#222">
					regarde ça 👀
				</text>
			</g>
		)}
		{p > 0.5 && (
			<g>
				<rect x={-200} y={-180} width={360} height={220} rx={30} fill="#e6e6ec" />
				<rect x={-200} y={-180} width={360} height={120} rx={30} fill={VIOLET} />
				<text x={-20} y={-108} fontFamily={F} fontWeight={800} fontSize={44} fill="#fff" textAnchor="middle">
					Grandimi
				</text>
				<text x={-180} y={0} fontFamily={F} fontWeight={600} fontSize={30} fill="#3a56d4">
					grandimi.com
				</text>
			</g>
		)}
	</g>
);

export const EcranQuestion: React.FC<{p: number}> = ({p}) => {
	const choix = ['Moins de 6 h', '6 à 8 h', 'Plus de 8 h'];
	return (
		<g>
			<Entete titre="Grandimi" />
			<rect x={-190} y={-290} width={380} height={14} rx={7} fill="#e6e6ec" />
			<rect x={-190} y={-290} width={380 * (0.3 + 0.4 * p)} height={14} rx={7} fill={VIOLET} />
			<text x={0} y={-180} fontFamily={F} fontWeight={800} fontSize={40} fill="#222" textAnchor="middle">
				Tu dors combien
			</text>
			<text x={0} y={-130} fontFamily={F} fontWeight={800} fontSize={40} fill="#222" textAnchor="middle">
				d'heures par nuit ?
			</text>
			{choix.map((c, i) => {
				const sel = i === 0 && p > 0.5;
				return (
					<g key={i} transform={`translate(0,${-20 + i * 130})`}>
						<rect x={-190} y={0} width={380} height={100} rx={26} fill={sel ? VIOLET : '#f1f1f4'} stroke={sel ? VIOLET : '#d9d9e0'} strokeWidth={4} />
						<text x={0} y={64} fontFamily={F} fontWeight={700} fontSize={36} fill={sel ? '#fff' : '#222'} textAnchor="middle">
							{c}
						</text>
					</g>
				);
			})}
		</g>
	);
};

export const EcranResultat: React.FC<{p: number; revele: boolean}> = ({p, revele}) => {
	const h1 = 300 * Math.min(1, p * 2);
	const h2 = revele ? 380 : 0;
	return (
		<g>
			<Entete titre="Ton résultat" />
			<line x1={-200} y1={330} x2={200} y2={330} stroke="#d9d9e0" strokeWidth={6} />
			<rect x={-160} y={330 - h1} width={120} height={h1} rx={20} fill="#c7c7d4" />
			<text x={-100} y={310 - h1} fontFamily={F} fontWeight={800} fontSize={44} fill="#555" textAnchor="middle">
				1,62 m
			</text>
			<text x={-100} y={390} fontFamily={F} fontWeight={600} fontSize={26} fill="#555" textAnchor="middle">
				aujourd'hui
			</text>
			{revele && (
				<g>
					<rect x={40} y={330 - h2} width={120} height={h2} rx={20} fill={VIOLET} />
					<text x={100} y={300 - h2} fontFamily={F} fontWeight={800} fontSize={56} fill={VIOLET} textAnchor="middle">
						1,85 m
					</text>
					<text x={100} y={390} fontFamily={F} fontWeight={600} fontSize={26} fill={VIOLET} textAnchor="middle">
						taille adulte
					</text>
				</g>
			)}
		</g>
	);
};

export const EcranListe: React.FC<{titre: string; items: string[]; n: number; bon: boolean}> = ({titre, items, n, bon}) => (
	<g>
		<Entete titre={titre} />
		{items.slice(0, n).map((it, i) => (
			<g key={i} transform={`translate(0,${-250 + i * 150})`}>
				<rect x={-200} y={0} width={400} height={120} rx={26} fill={bon ? '#eafaf0' : '#fdecec'} />
				<circle cx={-140} cy={60} r={32} fill={bon ? '#22c55e' : '#e3262f'} />
				<text x={-140} y={74} fontFamily={F} fontWeight={800} fontSize={40} fill="#fff" textAnchor="middle">
					{bon ? '✓' : '✕'}
				</text>
				<text x={-90} y={74} fontFamily={F} fontWeight={700} fontSize={34} fill="#222">
					{it}
				</text>
			</g>
		))}
	</g>
);
