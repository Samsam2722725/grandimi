/**
 * Personnage 2D qui parle face caméra (copie du format « face caméra + écrans d'appli »).
 * Données : public/episodes/<id>/ (timeline.json, voice/voix.wav, amplitude.json, parleur.json).
 * npx remotion render Parleur out/x.mp4 --props='{"episode":"ce-gars"}'
 */
import React from 'react';
import {AbsoluteFill, Audio, CalculateMetadataFunction, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig, continueRender, delayRender} from 'remotion';
import {Timeline} from '../timing';
import {makeResolver} from '../episode/Episode';
import {Sfx, SfxName} from '../components/Sfx';

type Ancre = string | number;
type Expr = 'neutre' | 'surpris' | 'content' | 'pensif';
type Insert = {de: Ancre; a: Ancre; type: 'capture' | 'profil'; image?: string; zoom?: {a: Ancre; x: number; y: number; z: number}};
type Cfg = {
	expressions: {a: Ancre; e: Expr}[];
	gestes: {a: Ancre; fin: Ancre; g: 'pointe' | 'paume' | 'doigt-haut' | 'toi'}[];
	noirBlanc: {de: Ancre; a: Ancre}[];
	inserts: Insert[];
	profil?: {age: string; taille: string; pere: string; mere: string};
	sons: {a: Ancre; son: SfxName; volume?: number}[];
	accent: string;
};
export type ParleurProps = {episode: string; cfg?: Cfg; timeline?: Timeline; amp?: number[]};

export const calculateParleurMetadata: CalculateMetadataFunction<ParleurProps> = async ({props}) => {
	const b = `episodes/${props.episode}`;
	const [cfg, timeline, amp] = await Promise.all(['parleur.json', 'timeline.json', 'amplitude.json'].map((f) => fetch(staticFile(`${b}/${f}`)).then((r) => r.json())));
	return {durationInFrames: timeline.totalFrames, fps: 30, props: {...props, cfg, timeline, amp}};
};

const font = new FontFace('Oswald', `url(${staticFile('fonts/Oswald.ttf')})`);
const h = delayRender('police');
font.load().then((f) => { document.fonts.add(f); continueRender(h); });

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const SKIN = '#f1c7a3', SKIN_D = '#d9a47e', HAIR = '#2a1d17', SHIRT = '#1f2a44';

/* ───────── Personnage ───────── */
const Perso: React.FC<{f: number; amp: number[]; expr: Expr; geste: {g: string; t: number} | null}> = ({f, amp, expr, geste}) => {
	const a = (i: number) => amp[Math.max(0, Math.min(amp.length - 1, i))] ?? 0;
	const o = (a(f) * 0.6 + a(f - 1) * 0.25 + a(f + 1) * 0.15); // ouverture lissée
	const open = o < 0.08 ? 0 : Math.min(1, o * 1.25);
	const blink = [0, 74, 151, 233, 300, 388, 470, 545, 640, 731, 808, 880].some((b) => f >= b && f < b + 5) ? 0.1 : 1;
	const tilt = Math.sin(f / 23) * 2.5 + (o - 0.3) * 3;
	const bob = Math.sin(f / 11) * 6 + o * 10;
	const brow = expr === 'surpris' ? -26 : expr === 'pensif' ? 8 : expr === 'content' ? -10 : 0;
	const browTilt = expr === 'pensif' ? 10 : 0;
	const smile = expr === 'content' ? 1 : expr === 'pensif' ? -0.4 : 0.35;
	const eyeS = expr === 'surpris' ? 1.25 : 1;
	// bras
	const g = geste;
	const t = g ? g.t : 0;
	const lift = interpolate(t, [0, 8], [0, 1], clamp);
	const handY = 1920 - lift * (g?.g === 'toi' ? 760 : 680) + Math.sin(f / 5) * 10 * lift;
	const handX = g?.g === 'toi' ? 560 : 300;
	return (
		<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute'}}>
			<g transform={`translate(0 ${bob * 0.4})`}>
				{/* torse */}
				<path d="M60 1920 C70 1500 260 1360 540 1350 C820 1360 1010 1500 1020 1920 Z" fill={SHIRT} />
				<path d="M430 1355 L540 1520 L650 1355" fill="none" stroke="#162036" strokeWidth={22} strokeLinejoin="round" />
				<rect x={455} y={1170} width={170} height={210} rx={60} fill={SKIN_D} />
			</g>
			<g transform={`translate(0 ${bob}) rotate(${tilt} 540 1150)`}>
				{/* oreilles */}
				<ellipse cx={262} cy={830} rx={48} ry={78} fill={SKIN_D} />
				<ellipse cx={818} cy={830} rx={48} ry={78} fill={SKIN_D} />
				{/* tête */}
				<path d="M270 700 C270 470 400 390 540 390 C680 390 810 470 810 700 C810 960 720 1200 540 1200 C360 1200 270 960 270 700 Z" fill={SKIN} />
				{/* cheveux */}
				<path d="M250 760 C220 520 330 330 540 330 C760 330 870 500 830 770 C810 640 780 590 740 560 C650 620 470 610 380 560 C320 600 280 660 250 760 Z" fill={HAIR} />
				<path d="M380 560 C430 640 520 650 600 600" fill="none" stroke={HAIR} strokeWidth={40} strokeLinecap="round" />
				{/* sourcils */}
				<g transform={`translate(0 ${brow})`}>
					<rect x={350} y={658} width={130} height={24} rx={12} fill={HAIR} transform={`rotate(${-browTilt - 4} 415 670)`} />
					<rect x={600} y={658} width={130} height={24} rx={12} fill={HAIR} transform={`rotate(${browTilt + 4} 665 670)`} />
				</g>
				{/* yeux */}
				{[415, 665].map((x) => (
					<g key={x} transform={`translate(${x} 760) scale(${eyeS} ${eyeS * blink})`}>
						<ellipse rx={50} ry={40} fill="#fff" />
						<circle cx={Math.sin(f / 40) * 6} r={25} fill="#3b2a20" />
						<circle cx={Math.sin(f / 40) * 6 + 8} cy={-9} r={8} fill="#fff" />
					</g>
				))}
				{/* nez */}
				<path d="M540 800 C530 870 510 900 520 920 C535 935 560 930 572 918" fill="none" stroke={SKIN_D} strokeWidth={12} strokeLinecap="round" />
				{/* bouche */}
				<g transform="translate(540 1030)">
					{open > 0 ? (
						<>
							<path d={`M-80 0 Q0 ${18 * smile} 80 0 Q0 ${30 + open * 95} -80 0 Z`} fill="#5a1e1e" />
							<path d={`M-55 ${6 + open * 4} Q0 ${12} 55 ${6 + open * 4} L45 ${14} Q0 22 -45 14 Z`} fill="#fff" opacity={open > 0.3 ? 1 : 0} />
							<ellipse cy={18 + open * 60} rx={40} ry={8 + open * 12} fill="#d9606a" opacity={open > 0.4 ? 1 : 0} />
						</>
					) : (
						<path d={`M-75 0 Q0 ${45 * smile} 75 0`} fill="none" stroke="#5a1e1e" strokeWidth={13} strokeLinecap="round" />
					)}
				</g>
			</g>
			{/* main */}
			{g && lift > 0 ? (
				<g transform={`translate(${handX} ${handY})`}>
					<path d={`M0 60 L${g.g === 'toi' ? 0 : -60} 900`} stroke={SHIRT} strokeWidth={170} strokeLinecap="round" />
					<ellipse rx={88} ry={100} fill={SKIN} />
					{g.g === 'paume'
						? [-60, -20, 20, 60].map((x) => <rect key={x} x={x - 17} y={-190} width={34} height={120} rx={17} fill={SKIN} />)
						: g.g === 'toi'
						? <circle r={60} cy={-20} fill={SKIN_D} />
						: <rect x={-20} y={-230} width={40} height={160} rx={20} fill={SKIN} />}
				</g>
			) : null}
		</svg>
	);
};

/* ───────── Décor : mur de chambre ───────── */
const Mur: React.FC = () => (
	<AbsoluteFill style={{background: 'linear-gradient(180deg,#e9e2cf 0%,#d8cfb8 100%)'}}>
		<div style={{position: 'absolute', left: 870, top: 0, width: 230, height: 1920, background: '#cdb08a', boxShadow: 'inset 18px 0 0 #b8966d'}} />
		<div style={{position: 'absolute', left: 90, top: 150, width: 120, height: 80, background: '#f6f3ea', border: '6px solid #c9c2b0', borderRadius: 6}} />
	</AbsoluteFill>
);

/* ───────── Sous-titres : 2-3 mots, majuscules, mot actif surligné ───────── */
const SousTitres: React.FC<{tl: Timeline; accent: string}> = ({tl, accent}) => {
	const f = useCurrentFrame();
	const words = tl.lines.flatMap((l) => l.words);
	const groups: {from: number; w: {w: string; f: number}[]}[] = [];
	let cur: {w: string; f: number}[] = [];
	for (const w of words) {
		cur.push(w);
		if (cur.length >= 3 || cur.map((x) => x.w).join(' ').length > 16 || /[,.?!]$/.test(w.w)) { groups.push({from: cur[0].f, w: cur}); cur = []; }
	}
	if (cur.length) groups.push({from: cur[0].f, w: cur});
	const g = [...groups].reverse().find((x) => f >= x.from);
	if (!g) return null;
	const act = [...g.w].reverse().find((x) => f >= x.f);
	return (
		<div style={{position: 'absolute', top: 1360, left: 30, right: 30, textAlign: 'center', fontFamily: 'Oswald', fontWeight: 700, fontSize: 104, lineHeight: 1.15, textTransform: 'uppercase', letterSpacing: 1}}>
			{g.w.map((x, i) => (
				<span key={i} style={{display: 'inline-block', margin: '0 10px', padding: '0 14px', borderRadius: 14, color: '#fff', background: x === act ? accent : 'transparent', WebkitTextStroke: x === act ? '0px' : '5px #000', paintOrder: 'stroke fill', textShadow: '0 4px 10px rgba(0,0,0,.45)'}}>
					{x.w.replace(/[,.:;?!]$/, '')}
				</span>
			))}
		</div>
	);
};

/* ───────── Écrans incrustés ───────── */
const Carte: React.FC<{ins: Insert; start: number; end: number; resolve: (a: Ancre) => number; profil?: Cfg['profil']}> = ({ins, start, end, resolve, profil}) => {
	const f = useCurrentFrame() + start;
	const {fps} = useVideoConfig();
	const s = spring({frame: f - start, fps, config: {damping: 13, mass: 0.6}});
	const out = interpolate(f, [end - 5, end], [1, 0], clamp);
	let zx = 0, zy = 0, zz = 1;
	if (ins.zoom) {
		const t = spring({frame: f - resolve(ins.zoom.a), fps, config: {damping: 20}});
		zz = 1 + (ins.zoom.z - 1) * t; zx = ins.zoom.x * t; zy = ins.zoom.y * t;
	}
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: out}}>
			<div style={{width: 760, height: 1300, marginTop: -230, borderRadius: 48, overflow: 'hidden', background: '#0d0d0d', boxShadow: '0 30px 80px rgba(0,0,0,.55)', border: '10px solid #111', transform: `scale(${0.5 + 0.5 * s}) rotate(${(1 - s) * -6}deg)`}}>
				{ins.type === 'capture' ? (
					<Img src={staticFile(ins.image!)} style={{width: 760, transformOrigin: 'center', transform: `scale(${zz}) translate(${-zx}px, ${-zy}px)`}} />
				) : (
					<Profil p={profil!} />
				)}
			</div>
		</AbsoluteFill>
	);
};

const Profil: React.FC<{p: NonNullable<Cfg['profil']>}> = ({p}) => {
	const row = (l: string, v: string, c = '#fff') => (
		<div style={{display: 'flex', justifyContent: 'space-between', padding: '34px 44px', margin: '0 36px 22px', background: '#1c1c1e', borderRadius: 26, fontSize: 52}}>
			<span style={{color: '#9a9a9f'}}>{l}</span><b style={{color: c}}>{v}</b>
		</div>
	);
	return (
		<div style={{fontFamily: 'Inter, sans-serif', color: '#fff', paddingTop: 90}}>
			<div style={{textAlign: 'center', fontSize: 58, fontWeight: 800, marginBottom: 40}}>Profil</div>
			<div style={{width: 170, height: 170, borderRadius: 85, background: '#ff5a1f', margin: '0 auto 50px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 90}}>👤</div>
			{row('Âge', p.age)}{row('Taille', p.taille)}
			<div style={{fontSize: 40, color: '#9a9a9f', margin: '40px 56px 20px'}}>Famille</div>
			{row('Père', p.pere, '#ff8a4c')}{row('Mère', p.mere, '#ff8a4c')}
			<div style={{textAlign: 'center', marginTop: 40, fontSize: 40, color: '#ff5a1f', fontWeight: 800}}>grandimi.com</div>
		</div>
	);
};

/* ───────── Composition ───────── */
export const Parleur: React.FC<ParleurProps> = ({episode, cfg, timeline, amp}) => {
	const f = useCurrentFrame();
	if (!cfg || !timeline || !amp) return null;
	const R = makeResolver(timeline);
	const at = <T extends {a: Ancre}>(xs: T[]) => [...xs].reverse().find((x) => f >= R(x.a));
	const expr = at(cfg.expressions)?.e ?? 'neutre';
	const g = cfg.gestes.find((x) => f >= R(x.a) && f < R(x.fin));
	const geste = g ? {g: g.g, t: Math.min(f - R(g.a), R(g.fin) - f)} : null;
	const nb = cfg.noirBlanc.some((x) => f >= R(x.de) && f < R(x.a));
	return (
		<AbsoluteFill style={{background: '#000'}}>
			<Audio src={staticFile(`episodes/${episode}/voice/voix.wav`)} />
			<AbsoluteFill style={{filter: nb ? 'grayscale(1) contrast(1.1)' : undefined}}>
				<Mur />
				<Perso f={f} amp={amp} expr={expr} geste={geste} />
				{cfg.inserts.map((ins, i) => {
					const s = R(ins.de), e = R(ins.a);
					return (
						<Sequence key={i} from={s} durationInFrames={e - s}>
							<Carte ins={{...ins, image: ins.image && `episodes/${episode}/${ins.image}`}} start={s} end={e} resolve={R} profil={cfg.profil} />
						</Sequence>
					);
				})}
			</AbsoluteFill>
			<SousTitres tl={timeline} accent={cfg.accent} />
			{cfg.sons.map((s, i) => <Sfx key={i} at={R(s.a)} name={s.son} volume={s.volume ?? 0.22} />)}
		</AbsoluteFill>
	);
};
