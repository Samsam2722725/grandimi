import React from 'react';
import {TRAIT} from './Persos';

/* Décor fête foraine en SVG (monde 1600 x 2400), style plat pastel. */
export const W = 1600;
export const H = 2400;
export const SOL = 1500; // ligne d'horizon du carrelage

const couleurs = ['#e0322d', '#3f6fb5', '#4fae5a', '#f2c94c', '#f08a3c', '#e86aa6'];

export const DecorFoire: React.FC<{t: number}> = ({t}) => {
	const stands = Array.from({length: 6}, (_, i) => i);
	return (
		<g>
			<defs>
				<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#f6b98a" />
					<stop offset="1" stopColor="#fde3c3" />
				</linearGradient>
			</defs>
			<rect x={0} y={0} width={W} height={SOL} fill="url(#ciel)" />
			{/* grande roue */}
			<g transform={`translate(1250,620) rotate(${t * 6})`}>
				<circle r={330} fill="none" stroke="#e0322d" strokeWidth={14} />
				<circle r={300} fill="none" stroke="#f3a08a" strokeWidth={6} />
				{Array.from({length: 12}, (_, i) => (
					<g key={i} transform={`rotate(${i * 30})`}>
						<line x1={0} y1={0} x2={0} y2={-330} stroke="#e0322d" strokeWidth={6} />
						<g transform={`translate(0,-330) rotate(${-i * 30 - t * 6})`}>
							<rect x={-26} y={0} width={52} height={40} rx={10} fill={couleurs[i % 6]} stroke={TRAIT} strokeWidth={5} />
						</g>
					</g>
				))}
				<circle r={30} fill="#f2c94c" stroke={TRAIT} strokeWidth={6} />
			</g>
			<path d="M1250 620 L1100 1150 M1250 620 L1400 1150" stroke="#c9503f" strokeWidth={18} />
			{/* grand 8 */}
			<g fill="none" strokeLinecap="round">
				<path id="rail" d="M-50 900 Q150 250 330 700 Q450 1000 600 420 Q700 120 820 600 Q900 900 1050 760 Q1200 600 1700 980" stroke="#d9413a" strokeWidth={26} />
				<path d="M-50 930 Q150 280 330 730 Q450 1030 600 450 Q700 150 820 630 Q900 930 1050 790 Q1200 630 1700 1010" stroke="#f3a08a" strokeWidth={8} />
				{Array.from({length: 16}, (_, i) => (
					<line key={i} x1={i * 100} y1={1200} x2={i * 100 + 10} y2={[700, 450, 500, 750, 900, 600, 420, 300, 500, 760, 800, 760, 700, 800, 900, 980][i]} stroke="#e6a093" strokeWidth={10} />
				))}
			</g>
			{/* guirlande */}
			<path d="M0 1080 Q400 1160 800 1080 Q1200 1160 1600 1080" stroke={TRAIT} strokeWidth={4} fill="none" />
			{Array.from({length: 17}, (_, i) => {
				const x = i * 100;
				const y = 1080 + Math.sin((i % 8) / 8 * Math.PI) * 70;
				const on = (Math.floor(t * 3) + i) % 3 !== 0;
				return <circle key={i} cx={x} cy={y + 14} r={12} fill={on ? '#fff3b0' : '#f2c94c'} stroke={TRAIT} strokeWidth={4} />;
			})}
			{/* stands */}
			{stands.map((i) => {
				const x = i * 280 - 40;
				const c = couleurs[(i * 2) % 6];
				return (
					<g key={i} transform={`translate(${x},1150)`}>
						<rect x={0} y={110} width={260} height={240} fill="#fff6e6" stroke={TRAIT} strokeWidth={6} />
						<rect x={20} y={150} width={220} height={110} fill="#c9e7ef" stroke={TRAIT} strokeWidth={5} />
						{[0, 1, 2].map((k) => (
							<g key={k} transform={`translate(${60 + k * 70},215)`}>
								<circle r={24} fill={['#9bd59b', '#f6a5c0', '#a8c8f0'][k]} stroke={TRAIT} strokeWidth={4} />
								<circle cx={-9} cy={-2} r={3} fill={TRAIT} />
								<circle cx={9} cy={-2} r={3} fill={TRAIT} />
							</g>
						))}
						{Array.from({length: 5}, (_, k) => (
							<path key={k} d={`M${k * 52} 110 L${k * 52 + 26} 0 L${k * 52 + 52} 110 Z`} fill={k % 2 ? '#fff' : c} stroke={TRAIT} strokeWidth={5} strokeLinejoin="round" />
						))}
						<circle cx={130} cy={70} r={34} fill="#fff" stroke={TRAIT} strokeWidth={5} />
						<path d="M118 66 a8 8 0 0 1 12 -8 a8 8 0 0 1 12 8 l-12 14 z" fill="#e0322d" />
					</g>
				);
			})}
			{/* sol carrelé */}
			<rect x={-800} y={SOL} width={W + 1600} height={H} fill="#f4d3a4" />
			{Array.from({length: 12}, (_, i) => {
				const y = SOL + Math.pow(i / 11, 1.6) * (H - SOL);
				return <line key={`h${i}`} x1={0} y1={y} x2={W} y2={y} stroke="#e2b77f" strokeWidth={4} />;
			})}
			{Array.from({length: 21}, (_, i) => {
				const xb = (i - 10) * 260 + W / 2;
				const xh = (i - 10) * 90 + W / 2;
				return <line key={`v${i}`} x1={xh} y1={SOL} x2={xb} y2={H} stroke="#e2b77f" strokeWidth={4} />;
			})}
			<rect x={0} y={SOL - 4} width={W} height={10} fill="#e2b77f" />
		</g>
	);
};

/* Confettis posés au sol + quelques-uns qui tombent. */
export const Confettis: React.FC<{t: number}> = ({t}) => {
	const r = (n: number) => {
		const s = Math.sin(n * 127.1) * 43758.5;
		return s - Math.floor(s);
	};
	return (
		<g>
			{Array.from({length: 70}, (_, i) => {
				const x = r(i) * W;
				const y = SOL + 40 + r(i + 99) * (H - SOL - 60);
				return <rect key={i} x={x} y={y} width={i % 5 ? 14 : 46} height={i % 5 ? 8 : 18} rx={3} fill={couleurs[i % 6]} transform={`rotate(${r(i + 7) * 180} ${x} ${y})`} />;
			})}
			{Array.from({length: 14}, (_, i) => {
				const x = r(i + 300) * W + Math.sin(t * 2 + i) * 30;
				const y = ((r(i + 400) * H + t * 140) % (H + 100)) - 50;
				return <rect key={`f${i}`} x={x} y={y} width={16} height={9} rx={3} fill={couleurs[i % 6]} transform={`rotate(${t * 200 + i * 40} ${x} ${y})`} />;
			})}
		</g>
	);
};

/* Wagon du grand 8 qui passe au loin. */
export const Wagon: React.FC<{p: number}> = ({p}) => {
	const x = -100 + p * 1800;
	const y = 760 + Math.sin(p * 9) * 160;
	return (
		<g transform={`translate(${x},${y}) rotate(${Math.cos(p * 9) * 25})`}>
			<rect x={-60} y={-40} width={120} height={60} rx={14} fill="#f2c94c" stroke={TRAIT} strokeWidth={6} />
			<circle cx={-25} cy={-55} r={16} fill="#f3c9a1" stroke={TRAIT} strokeWidth={5} />
			<circle cx={25} cy={-55} r={16} fill="#f3c9a1" stroke={TRAIT} strokeWidth={5} />
			<path d="M15 -70 L35 -100 M-35 -70 L-15 -100" stroke="#f3c9a1" strokeWidth={10} strokeLinecap="round" />
		</g>
	);
};
