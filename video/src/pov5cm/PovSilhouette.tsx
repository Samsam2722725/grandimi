// « Pov : j'ai pris +5 cm en 1 mois et demi » : même style que « 2 erreurs » (Croissance).
import React from 'react';
import {AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ease, pop, shake} from '../anim';
import {mixPose, Person, Pose} from '../components/Person';
import {Particles, Ruler, SvgText, UpArrow} from '../components/Props';
import {Sfx} from '../components/Sfx';
import {Hl, PopText} from '../components/Text';
import {C, FONT} from '../theme';
import {makeTiming, Timeline} from '../timing';
import tl from './timeline.json';

const T = makeTiming(tl as Timeline);
const {lines, line, wordAt} = T;
const POV_FRAMES = (tl as Timeline).totalFrames;

type P = {from: number};
const lerp = (f: number, a: number, b: number, v0: number, v1: number) =>
	interpolate(f, [a, b], [v0, v1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

const Svg: React.FC<{children: React.ReactNode}> = ({children}) => (
	<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
		{children}
	</svg>
);
const Enter: React.FC<{children: React.ReactNode}> = ({children}) => {
	const t = ease(useCurrentFrame(), 0, 8);
	return <AbsoluteFill style={{opacity: t, transform: `translateY(${(1 - t) * 50}px)`}}>{children}</AbsoluteFill>;
};

const CHEER: Pose = {ls: -150, le: -10, rs: 150, re: 10, head: 0};
const POINT: Pose = {rs: 118, re: -14, ls: -10, head: 6};
const SHRUG: Pose = {ls: -32, le: -88, rs: 32, re: 88, head: 8};

/** Pastille arrondie (texte blanc sur couleur). */
const Pill: React.FC<{at: number; x: number; y: number; color: string; size?: number; children: React.ReactNode; rotate?: number}> = ({
	at,
	x,
	y,
	color,
	size = 64,
	children,
	rotate = 0,
}) => {
	const f = useCurrentFrame();
	if (f < at) return null;
	const s = pop(f, at, 9);
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				transform: `translate(-50%,-50%) scale(${s}) rotate(${rotate}deg)`,
				background: color,
				color: '#fff',
				fontFamily: FONT,
				fontWeight: 900,
				fontSize: size,
				padding: `${size * 0.22}px ${size * 0.5}px`,
				borderRadius: size,
				whiteSpace: 'nowrap',
				letterSpacing: -1,
				boxShadow: '0 12px 0 rgba(0,0,0,0.12)',
			}}
		>
			{children}
		</div>
	);
};

/** Personnage qui grandit le long d'une toise ; `g` de 0 à 1. */
const Grower: React.FC<{x: number; g: number; pose?: Pose}> = ({x, g, pose = {}}) => (
	<g>
		<Ruler x={x + 200} top={600} bottom={1300} />
		{/* ancienne taille en fantôme */}
		<Person x={x} y={1050} scale={1.05} color={C.gray} shadow={false} />
		<Person x={x} y={1050 - 0} scale={1.05 + 0.1 * g} pose={pose} />
		<line x1={x - 150} x2={x + 260} y1={668} y2={668} stroke={C.grayDark} strokeWidth={5} strokeDasharray="14 12" />
		{g > 0.02 ? (
			<line x1={x - 150} x2={x + 260} y1={668 - 62 * g} y2={668 - 62 * g} stroke={C.green} strokeWidth={7} strokeDasharray="14 12" />
		) : null}
	</g>
);

/* 1. Accroche */
const Hook: React.FC<P> = ({from}) => {
	const f = useCurrentFrame();
	const w = (x: string) => wordAt('hook', x) - from;
	const cinq = w('5');
	const mois = w('mois');
	const age = w('19');
	const g = ease(f, cinq, 18);
	const cheer = pop(f, mois + 4, 14);
	return (
		<AbsoluteFill>
			<Svg>
				<Grower x={430} g={g} pose={mixPose({}, CHEER, cheer)} />
				<Particles frame={f} start={cinq} x={430} y={620} spread={300} />
			</Svg>
			<PopText at={0} y={150} size={62} weight={800}>
				POV : j'ai pris <Hl color={C.green}>+5 cm</Hl>
				<br />
				en 1 mois et demi 🤯
			</PopText>
			<Pill at={cinq + 6} x={820} y={560} color={C.green} size={70}>
				+5 CM
			</Pill>
			<Pill at={mois} x={260} y={460} color={C.ink} size={48} rotate={-4}>
				📅 1 mois ½
			</Pill>
			<Pill at={age} x={300} y={1230} color={C.orange} size={64} rotate={3}>
				19 ANS
			</Pill>
			<Sfx at={cinq} name="whoosh" volume={0.2} />
			<Sfx at={cinq + 6} name="pop" />
			<Sfx at={age} name="slam" volume={0.45} />
		</AbsoluteFill>
	);
};

/* 2. Vous aussi */
const Vous: React.FC<P> = ({from}) => {
	const f = useCurrentFrame();
	const w = (x: string) => wordAt('vous', x) - from;
	const montre = w('montre');
	const aussi = w('aussi');
	const faire = w('faire');
	const point = pop(f, montre, 14);
	return (
		<Enter>
			<Svg>
				<Person x={330} y={1040} scale={1.1} pose={mixPose({}, POINT, point)} />
				{f >= faire ? <UpArrow x={760} bottom={1250} h={380 * ease(f, faire, 14)} color={C.green} /> : null}
			</Svg>
			<PopText at={montre} y={220} size={84}>
				je vous montre <Hl>comment</Hl>
			</PopText>
			<PopText at={aussi} y={420} size={130} color={C.orange} rotate={-3}>
				toi aussi 👉
			</PopText>
			<Sfx at={aussi} name="pop" />
		</Enter>
	);
};

/* 3. À partir de 13 ans */
const Age: React.FC<P> = ({from}) => {
	const f = useCurrentFrame();
	const w = (x: string) => wordAt('age', x) - from;
	const treize = w('13');
	const dessous = w('dessous');
	const croiss = w('croissance');
	const calc = w('calculable');
	const shrug = pop(f, croiss, 14);
	return (
		<Enter>
			<Svg>
				<Person x={330} y={1060} scale={1.05} />
				<Person x={760} y={1150} scale={0.7} color={C.grayDark} pose={mixPose({}, SHRUG, shrug)} />
				{f >= dessous
					? [
							{x: 680, y: 760, r: -15, d: 0},
							{x: 850, y: 700, r: 12, d: 4},
						].map((q, i) =>
							f >= dessous + q.d ? (
								<g key={i} transform={`translate(${q.x},${q.y}) rotate(${q.r + shake(f + i * 5, 6)}) scale(${pop(f, dessous + q.d, 9)})`}>
									<SvgText x={0} y={0} size={110} color={C.red}>
										?
									</SvgText>
								</g>
							) : null,
						)
					: null}
				<SvgText x={330} y={1340} size={46}>
					13 ans +
				</SvgText>
				<SvgText x={760} y={1340} size={46} color={C.grayDark}>
					- de 13 ans
				</SvgText>
			</Svg>
			<PopText at={treize - 4} y={180} size={86}>
				à partir de
			</PopText>
			<PopText at={treize} y={280} size={170} color={C.orange} rotate={-3}>
				13 ans
			</PopText>
			<Pill at={calc} x={540} y={560} color={C.red} size={60} rotate={-3}>
				❌ PAS CALCULABLE
			</Pill>
			<Sfx at={treize} name="slam" volume={0.4} />
			<Sfx at={calc} name="wrong" volume={0.3} />
		</Enter>
	);
};

/* 4. Le site : recherche Google « grandimi » */
const Site: React.FC<P> = ({from}) => {
	const f = useCurrentFrame();
	const w = (x: string) => wordAt('site', x) - from;
	const site = w('site');
	const g = w('Grandimi');
	const word = 'grandimi';
	const typeStart = site;
	const n = Math.max(0, Math.min(word.length, Math.floor((f - typeStart) / 2)));
	const res = pop(f, typeStart + 17, 12);
	const tap = f >= g;
	return (
		<Enter>
			<PopText at={0} y={170} size={84}>
				le site que <Hl>j'ai utilisé</Hl>
			</PopText>
			<div
				style={{
					position: 'absolute',
					left: 90,
					right: 90,
					top: 470,
					borderRadius: 36,
					background: '#202124',
					padding: 34,
					fontFamily: 'Arial, sans-serif',
					color: '#e8eaed',
					boxShadow: '0 30px 60px rgba(0,0,0,0.25)',
				}}
			>
				<div style={{display: 'flex', alignItems: 'center', background: '#303134', borderRadius: 60, padding: '22px 34px', fontSize: 46}}>
					<span style={{fontWeight: 700, fontSize: 52, marginRight: 26}}>
						<span style={{color: '#4285f4'}}>G</span>
					</span>
					<span>{word.slice(0, n)}</span>
					<span style={{opacity: f % 16 < 8 && n < word.length ? 1 : 0}}>|</span>
					<span style={{marginLeft: 'auto', color: '#9aa0a6'}}>✕</span>
				</div>
				<div style={{display: 'flex', gap: 34, fontSize: 30, color: '#9aa0a6', margin: '28px 10px 0'}}>
					<span>Mode IA</span>
					<span style={{color: '#e8eaed', borderBottom: '4px solid #e8eaed'}}>Tous</span>
					<span>Images</span>
					<span>Actualités</span>
					<span>Vidéos</span>
				</div>
				<div
					style={{
						marginTop: 30,
						padding: 26,
						borderRadius: 24,
						opacity: res,
						transform: `translateY(${(1 - res) * 30}px) scale(${tap ? 1 - 0.03 * Math.max(0, 1 - (f - g) / 6) : 1})`,
						background: tap ? '#2a2b2e' : 'transparent',
						outline: tap ? `5px solid ${C.orange}` : 'none',
					}}
				>
					<div style={{display: 'flex', alignItems: 'center', gap: 20}}>
						<div style={{width: 62, height: 62, borderRadius: 31, background: C.orange, color: '#fff', fontWeight: 900, fontSize: 36, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
							g
						</div>
						<div>
							<div style={{fontSize: 32}}>grandimi.com</div>
							<div style={{fontSize: 24, color: '#9aa0a6'}}>https://grandimi.com</div>
						</div>
					</div>
					<div style={{fontSize: 48, color: '#8ab4f8', margin: '18px 0 10px'}}>Grandimi</div>
					<div style={{fontSize: 28, color: '#bdc1c6', lineHeight: 1.35}}>
						Estime ta taille adulte et reçois une routine adaptée pour atteindre ton plein potentiel.
					</div>
				</div>
			</div>
			<PopText at={g} y={1260} size={150} color={C.orange} rotate={-2}>
				Grandimi
			</PopText>
			{tap ? <div style={{position: 'absolute', left: 760, top: 900, fontSize: 110, transform: `scale(${pop(f, g)})`}}>👆</div> : null}
			<Sfx at={g} name="sparkle" volume={0.5} />
		</Enter>
	);
};

/* 5. Tout suivi */
const Row: React.FC<{at: number; icon: string; label: string; y: number}> = ({at, icon, label, y}) => {
	const f = useCurrentFrame();
	if (f < at) return null;
	const t = pop(f, at, 13);
	return (
		<div
			style={{
				position: 'absolute',
				left: 150,
				right: 150,
				top: y,
				height: 140,
				borderRadius: 34,
				background: C.orangeSoft,
				display: 'flex',
				alignItems: 'center',
				padding: '0 36px',
				fontFamily: FONT,
				fontSize: 58,
				fontWeight: 900,
				color: C.ink,
				transform: `translateX(${(1 - t) * 160}px)`,
				opacity: Math.min(1, t * 1.5),
			}}
		>
			<span style={{fontSize: 70, marginRight: 26}}>{icon}</span>
			<span style={{flex: 1}}>{label}</span>
			<span style={{width: 76, height: 76, borderRadius: 38, background: C.green, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 46}}>
				✓
			</span>
		</div>
	);
};
const Suivi: React.FC<P> = ({from}) => {
	const f = useCurrentFrame();
	const w = (x: string) => wordAt('suivi', x) - from;
	return (
		<Enter>
			<PopText at={0} y={170} size={80}>
				en <Hl>1 mois ½</Hl>
			</PopText>
			<PopText at={w('tout')} y={290} size={110} color={C.orange} rotate={-2}>
				j'ai tout suivi
			</PopText>
			<Row at={w('routine')} icon="📋" label="Routine" y={620} />
			<Row at={w('séance')} icon="🧍" label="Séance posture" y={800} />
			<Row at={w('totale')} icon="📈" label="Suivi" y={980} />
			<Pill at={w('totale')} x={540} y={1290} color={C.ink} size={74} rotate={-3}>
				LA TOTALE 🔥
			</Pill>
			<Sfx at={w('routine')} name="pop" volume={0.4} />
			<Sfx at={w('séance')} name="pop" volume={0.4} />
			<Sfx at={w('totale')} name="ding" volume={0.45} />
		</Enter>
	);
};

/* 6. Et juste grandi */
const Grandi: React.FC<P> = ({from}) => {
	const f = useCurrentFrame();
	const gr = wordAt('grandi', 'grandi') - from;
	const g = ease(f, gr - 4, 16);
	return (
		<Enter>
			<Svg>
				<Grower x={430} g={g} pose={mixPose({}, CHEER, pop(f, gr, 14))} />
				<Particles frame={f} start={gr} x={430} y={620} spread={300} />
			</Svg>
			<PopText at={0} y={170} size={90}>
				un bon <Hl>suivi</Hl>
			</PopText>
			<PopText at={gr} y={1360} size={96} color={C.green} rotate={-3}>
				et juste grandi 🚀
			</PopText>
			<Pill at={gr + 6} x={820} y={560} color={C.green} size={70}>
				+5 CM
			</Pill>
			<Sfx at={gr} name="sparkle" volume={0.45} />
		</Enter>
	);
};

/* 7. Trois choses */
const Trois: React.FC<P> = ({from}) => {
	const f = useCurrentFrame();
	const w = (x: string) => wordAt('trois', x) - from;
	const trois = w('trois');
	const vite = w('vite');
	const meth = w('méthodes');
	const items = ['Routine', 'Posture', 'Suivi'];
	return (
		<Enter>
			<PopText at={trois} y={160} size={130} rotate={-2}>
				<Hl>3</Hl> choses
			</PopText>
			{items.map((it, i) => {
				const at = trois + 4 + i * 5;
				if (f < at) return null;
				const s = pop(f, at, 9);
				return (
					<div key={it} style={{position: 'absolute', left: 90 + i * 310, top: 420, width: 280, textAlign: 'center', fontFamily: FONT, fontWeight: 900, transform: `scale(${s})`}}>
						<div style={{margin: '0 auto', width: 170, height: 170, borderRadius: 85, background: C.orange, color: '#fff', fontSize: 100, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
							{i + 1}
						</div>
						<div style={{fontSize: 48, marginTop: 16}}>{it}</div>
					</div>
				);
			})}
			<Svg>
				{f >= vite
					? [250, 540, 830].map((x, i) => <UpArrow key={x} x={x} bottom={1280} h={lerp(f, vite + i * 2, vite + 12 + i * 2, 0, 300 + i * 40) + shake(f, 3)} color={C.green} />)
					: null}
			</Svg>
			<PopText at={vite} y={1320} size={96} color={C.green} rotate={-2}>
				très très vite
			</PopText>
			<Pill at={meth} x={540} y={760} color={C.ink} size={58} rotate={2}>
				✅ les bonnes méthodes
			</Pill>
			<Sfx at={trois} name="slam" volume={0.4} />
			<Sfx at={vite} name="whoosh" volume={0.2} />
		</Enter>
	);
};

/* 8. Fin */
const Fin: React.FC<P> = ({from}) => {
	const f = useCurrentFrame();
	const w = (x: string) => wordAt('fin', x) - from;
	const fini = w('fini');
	return (
		<Enter>
			<Svg>
				<Person x={540} y={1060} scale={1.1} pose={mixPose({}, CHEER, pop(f, fini, 14))} />
				{f >= fini ? <UpArrow x={830} bottom={1200} h={320 * ease(f, fini, 12)} color={C.green} /> : null}
			</Svg>
			<PopText at={0} y={170} size={84}>
				ne croyez pas que vous avez
			</PopText>
			<PopText at={fini} y={360} size={120} color={C.red} rotate={-3} shakeAmp={2}>
				fini de grandir
			</PopText>
			<Pill at={fini + 4} x={540} y={1300} color={C.orange} size={66}>
				🔗 grandimi.com
			</Pill>
			<Sfx at={fini} name="slam" volume={0.45} />
		</Enter>
	);
};

/* Sous-titres (même rendu que « 2 erreurs ») */
type W = {w: string; f: number};
const chunk = (words: W[]): W[][] => {
	const out: W[][] = [];
	let cur: W[] = [];
	for (const w of words) {
		const len = cur.map((x) => x.w).join(' ').length + w.w.length;
		if (cur.length && (cur.length >= 3 || len > 20)) {
			out.push(cur);
			cur = [];
		}
		cur.push(w);
		if (/[,.:;]$/.test(w.w)) {
			out.push(cur);
			cur = [];
		}
	}
	if (cur.length) out.push(cur);
	return out;
};
const CHUNKS = lines.map((l) => ({end: l.from + l.duration + 6, chunks: chunk(l.words)}));
const Captions: React.FC = () => {
	const f = useCurrentFrame();
	const l = CHUNKS.find((c) => f >= c.chunks[0][0].f && f < c.end);
	if (!l) return null;
	const current = [...l.chunks].reverse().find((c) => f >= c[0].f);
	if (!current) return null;
	const active = [...current].reverse().find((w) => f >= w.f);
	return (
		<div style={{position: 'absolute', top: 1560, left: 70, right: 70, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 66, lineHeight: 1.1, letterSpacing: -1}}>
			{current.map((w, i) => {
				const on = w === active;
				const s = on ? 1 + 0.12 * Math.max(0, 1 - (f - w.f) / 5) : 1;
				return (
					<span key={i} style={{display: 'inline-block', margin: '0 10px', color: on ? C.orange : C.ink, transform: `scale(${s})`}}>
						{w.w.replace(/[,.:;]$/, '')}
					</span>
				);
			})}
		</div>
	);
};

const start = (id: string) => Math.max(0, line(id).from - 3);
const SCENES: {from: number; C: React.FC<P>}[] = [
	{from: 0, C: Hook},
	{from: start('vous'), C: Vous},
	{from: start('age'), C: Age},
	{from: start('site'), C: Site},
	{from: start('suivi'), C: Suivi},
	{from: start('grandi'), C: Grandi},
	{from: start('trois'), C: Trois},
	{from: start('fin'), C: Fin},
];

export const PovSilhouette: React.FC = () => {
	const total = POV_FRAMES;
	return (
		<AbsoluteFill style={{background: C.bg}}>
			<Audio src={staticFile('sfx/music.wav')} volume={(f) => interpolate(f, [0, 10, total - 20, total], [0, 0.08, 0.08, 0], {extrapolateRight: 'clamp'})} />
			{lines.map((l) => (
				<Sequence key={l.id} from={l.from} durationInFrames={l.duration + 10} layout="none">
					<Audio src={staticFile(`pov5cm/voice/${l.id}.wav`)} />
				</Sequence>
			))}
			{SCENES.map((s, i) => {
				const to = i + 1 < SCENES.length ? SCENES[i + 1].from : total;
				return (
					<Sequence key={i} from={s.from} durationInFrames={to - s.from}>
						<s.C from={s.from} />
						{i > 0 ? <Sfx at={0} name="whoosh" volume={0.15} /> : null}
					</Sequence>
				);
			})}
			<Captions />
		</AbsoluteFill>
	);
};
