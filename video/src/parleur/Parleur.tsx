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
type Box = {x: number; y: number; w: number; h: number};
type Insert = {de: Ancre; a: Ancre; type: 'commentaire' | 'panneau' | 'chargement' | 'courbe' | 'profil' | 'glitch'; box: Box; image?: string; texte?: string[]; texte2?: string[]; entree?: 'coupe' | 'descend'};
type Cfg = {
	expressions: {a: Ancre; e: Expr}[];
	gestes: {a: Ancre; fin: Ancre; g: 'pointe' | 'paume' | 'doigt-haut' | 'toi'}[];
	noirBlanc: {de: Ancre; a: Ancre}[];
	inserts: Insert[];
	cameras: {a: Ancre; z: number; y?: number; x?: number; cote?: boolean}[];
	courbe?: {de: number; vers: number; fait: string; plusGrand: string};
	profil?: {age: string; taille: string; pere: string; mere: string; poids: string};
	sons: {a: Ancre; son: SfxName; volume?: number}[];
	accent: string;
};
export type ParleurProps = {episode: string; cfg?: Cfg; timeline?: Timeline; amp?: number[]};

export const calculateParleurMetadata: CalculateMetadataFunction<ParleurProps> = async ({props}) => {
	const b = `episodes/${props.episode}`;
	const [cfg, timeline, amp] = await Promise.all(['parleur.json', 'timeline.json', 'amplitude.json'].map((f) => fetch(staticFile(`${b}/${f}`)).then((r) => r.json())));
	return {durationInFrames: timeline.totalFrames, fps: 30, props: {...props, cfg, timeline, amp}};
};

const font = new FontFace('Anton', `url(${staticFile('fonts/Anton.ttf')})`);
const h = delayRender('police');
font.load().then((f) => { document.fonts.add(f); continueRender(h); });

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const SKIN = '#f1c7a3', SKIN_D = '#d9a47e', HAIR = '#2a1d17', SHIRT = '#1f2a44';

/* ───────── Personnage ───────── */
const Perso: React.FC<{f: number; amp: number[]; expr: Expr; geste: {g: string; t: number} | null; cote?: boolean}> = ({f, amp, expr, geste, cote}) => {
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
				<ellipse cx={cote ? 760 : 262} cy={830} rx={48} ry={78} fill={SKIN_D} />
				{cote ? null : <ellipse cx={818} cy={830} rx={48} ry={78} fill={SKIN_D} />}
				{/* tête */}
				<path d="M270 700 C270 470 400 390 540 390 C680 390 810 470 810 700 C810 960 720 1200 540 1200 C360 1200 270 960 270 700 Z" fill={SKIN} />
				{/* cheveux */}
				<path d="M250 760 C220 520 330 330 540 330 C760 330 870 500 830 770 C810 640 780 590 740 560 C650 620 470 610 380 560 C320 600 280 660 250 760 Z" fill={HAIR} />
				<path d="M380 560 C430 640 520 650 600 600" fill="none" stroke={HAIR} strokeWidth={40} strokeLinecap="round" />
				<g transform={cote ? 'translate(-95 10) scale(0.86 1)' : undefined} style={{transformOrigin: '540px 800px'}}>
				{/* sourcils */}
				<g transform={`translate(0 ${brow})`}>
					<rect x={350} y={658} width={130} height={24} rx={12} fill={HAIR} transform={`rotate(${-browTilt - 4} 415 670)`} />
					<rect x={600} y={658} width={130} height={24} rx={12} fill={HAIR} transform={`rotate(${browTilt + 4} 665 670)`} />
				</g>
				{/* yeux */}
				{[415, 665].map((x) => (
					<g key={x} transform={`translate(${x} 760) scale(${eyeS} ${eyeS * blink})`}>
						<ellipse rx={50} ry={40} fill="#fff" />
						<circle cx={cote ? -14 : Math.sin(f / 40) * 6} cy={cote ? 8 : 0} r={25} fill="#3b2a20" />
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
	<div style={{position: 'absolute', left: -700, top: -700, width: 2480, height: 3320, background: 'linear-gradient(180deg,#e9e2cf 0%,#d8cfb8 100%)'}}>
		<div style={{position: 'absolute', left: 1570, top: 0, width: 260, height: 3400, background: '#cdb08a', boxShadow: 'inset 18px 0 0 #b8966d'}} />
		<div style={{position: 'absolute', left: 790, top: 850, width: 120, height: 80, background: '#f6f3ea', border: '6px solid #c9c2b0', borderRadius: 6}} />
	</div>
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
		<div style={{position: 'absolute', top: 1366, left: 0, right: 0, textAlign: 'center', fontFamily: 'Anton', fontSize: 96, lineHeight: '122px', textTransform: 'uppercase', letterSpacing: 0, whiteSpace: 'nowrap'}}>
			{g.w.map((x, i) => (
				<span key={i} style={{display: 'inline-block', margin: '0 -4px', padding: '2px 12px', borderRadius: 24, color: '#fff', background: x === act ? accent : 'transparent', WebkitTextStroke: '4px #111', paintOrder: 'stroke fill', textShadow: '0 3px 6px rgba(0,0,0,.55)'}}>
					{x.w.replace(/[,.:;?!]$/, '')}
				</span>
			))}
		</div>
	);
};

/* ───────── Écrans incrustés : place et taille mesurées sur l'original (1080×1920) ───────── */
const Carte: React.FC<{ins: Insert; start: number; dur: number; cfg: Cfg}> = ({ins, dur, cfg}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {x, y, w, h} = ins.box;
	const dy = ins.entree === 'descend' ? interpolate(spring({frame: f, fps, config: {damping: 18}}), [0, 1], [-h - y, 0]) : 0;
	let body: React.ReactNode = null;
	if (ins.type === 'commentaire') body = <Commentaire lignes={ins.texte ?? []} />;
	if (ins.type === 'panneau') body = <Panneau titre={ins.texte?.[0] ?? ''} image={ins.image!} />;
	if (ins.type === 'chargement') body = <Chargement lignes={ins.texte ?? []} lignes2={ins.texte2 ?? []} f={f} dur={dur} />;
	if (ins.type === 'glitch') body = <Glitch f={f} />;
	if (ins.type === 'courbe') body = <Courbe c={cfg.courbe!} f={f} />;
	if (ins.type === 'profil') body = <Profil p={cfg.profil!} />;
	return <div style={{position: 'absolute', left: x, top: y + dy, width: ins.type === 'commentaire' ? undefined : w, height: ins.type === 'commentaire' ? undefined : h, overflow: ins.type === 'commentaire' ? 'visible' : 'hidden'}}>{body}</div>;
};

/** Bulle « Réponse au commentaire » (en haut à gauche, comme l'original). */
const Commentaire: React.FC<{lignes: string[]}> = ({lignes}) => (
	<div style={{position: 'relative', background: '#fff', borderRadius: 20, padding: '36px 34px 26px 103px', fontFamily: 'Inter, sans-serif', boxShadow: '0 2px 10px rgba(0,0,0,.12)'}}>
		<div style={{position: 'absolute', left: 21, top: 64, width: 63, height: 63, borderRadius: 32, background: '#dcdce0', overflow: 'hidden'}}>
			<div style={{position: 'absolute', left: 17, top: 12, width: 29, height: 29, borderRadius: 15, border: '5px solid #fff', boxSizing: 'border-box'}} />
			<div style={{position: 'absolute', left: 10, top: 44, width: 43, height: 30, borderRadius: '22px 22px 0 0', background: '#fff'}} />
		</div>
		<div style={{position: 'absolute', left: 0, bottom: -22, width: 0, height: 0, borderTop: '24px solid #fff', borderRight: '30px solid transparent'}} />
		<div style={{fontSize: 27, color: '#8a8a8e', marginBottom: 4, whiteSpace: 'nowrap'}}>{lignes[0]}</div>
		{lignes.slice(1).map((l, i) => <div key={i} style={{fontSize: 38, fontWeight: 700, color: '#111', lineHeight: '49px', whiteSpace: 'nowrap'}}>{l}</div>)}
	</div>
);

/** Panneau vert avec téléphone (« Project your height »). */
const Panneau: React.FC<{titre: string; image: string}> = ({titre, image}) => (
	<div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#c6f23a,#e5fb8c)', fontFamily: 'Inter, sans-serif'}}>
		<div style={{textAlign: 'center', marginTop: 46, fontSize: 40, fontWeight: 700, color: '#111'}}>{titre}</div>
		<div style={{position: 'absolute', left: 190, top: 140, width: 350, height: 740, borderRadius: 56, background: '#111', padding: 12, boxShadow: '0 10px 30px rgba(0,0,0,.3)'}}>
			<div style={{width: '100%', height: '100%', borderRadius: 46, overflow: 'hidden', background: '#0d0d0d'}}>
				<Accueil />
			</div>
		</div>
	</div>
);

/** Écran d'accueil de l'appli dans le téléphone du panneau vert. */
const Accueil: React.FC = () => {
	const L = '#c6f23a';
	const pts = Array.from({length: 30}, (_, i) => { const t = i / 29; return `${60 + t * 230},${300 - 200 / (1 + Math.exp(-(t - 0.4) * 8))}`; }).join(' ');
	return (
		<div style={{position: 'relative', width: '100%', height: '100%', background: '#0b0b0b', color: '#fff', fontFamily: 'Inter, sans-serif'}}>
			<div style={{display: 'flex', justifyContent: 'space-between', padding: '14px 26px 0', fontSize: 12, fontWeight: 700}}><span>5:20</span><span>▂▄ ◠ ▮</span></div>
			<div style={{textAlign: 'center', fontSize: 14, fontWeight: 700, marginTop: 14}}>Accueil</div>
			<div style={{display: 'flex', gap: 10, padding: '16px 24px 0'}}>
				<div style={{flex: 1, borderRadius: 10, background: '#1a2408', border: `1px solid ${L}`, padding: '8px 0', textAlign: 'center', fontSize: 9, color: '#bbb'}}>Taille actuelle<div style={{fontSize: 16, color: L, fontWeight: 800}}>170 cm</div></div>
				<div style={{flex: 1, borderRadius: 10, background: L, padding: '8px 0', textAlign: 'center', fontSize: 9, color: '#222'}}>Taille maximale<div style={{fontSize: 16, fontWeight: 800}}>177 cm</div></div>
			</div>
			<div style={{fontSize: 11, fontWeight: 700, padding: '22px 24px 0'}}>Taille projetée</div>
			<svg width={326} height={330} style={{position: 'absolute', left: 0, top: 200}}>
				{[0, 1, 2, 3, 4].map((i) => <text key={i} x={30} y={110 + i * 45} fill="#777" fontSize={9}>{177 - i * 9}</text>)}
				<polyline points={pts} fill="none" stroke="#fff" strokeWidth={2} />
			</svg>
			<div style={{position: 'absolute', left: -8, top: 250, background: '#fff', color: '#111', fontSize: 10, fontWeight: 700, borderRadius: 8, padding: '6px 10px', boxShadow: '0 2px 8px rgba(0,0,0,.4)', textAlign: 'center'}}>Prédictions<br />précises</div>
			<div style={{position: 'absolute', right: 14, top: 300, background: '#1f5fbf', color: '#fff', fontSize: 22, fontWeight: 800, borderRadius: 6, padding: '2px 10px', fontFamily: 'serif'}}>OMS</div>
			<div style={{position: 'absolute', right: 10, top: 344, background: '#fff', color: '#111', fontSize: 9, fontWeight: 700, borderRadius: 6, padding: '4px 8px'}}>Vraies données</div>
			<div style={{position: 'absolute', bottom: 46, left: 24, right: 24, display: 'flex', justifyContent: 'space-between', fontSize: 9}}>
				<span style={{color: L}}>100 % fait</span><span style={{color: '#aaa'}}>Plus grand que 75 %</span>
			</div>
			<div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 40, background: '#161616', display: 'flex', justifyContent: 'space-around', alignItems: 'center', fontSize: 13, color: '#777'}}>
				<span style={{color: L}}>⌂</span><span>▥</span><span>◎</span><span>♙</span><span>◇</span>
			</div>
		</div>
	);
};

/** Barre d'état iPhone : heure, île avec point rouge (enregistrement), réseau, wifi, batterie. */
const BarreEtat: React.FC<{heure: string; ile?: boolean; batterie?: string}> = ({heure, ile = true, batterie = '12'}) => (
	<div style={{position: 'relative', height: 70, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 34px', fontSize: 22, fontWeight: 700, color: '#fff', fontFamily: 'Inter, sans-serif'}}>
		<span>{heure} ▮</span>
		{ile ? (
			<span style={{position: 'absolute', left: '50%', top: 14, transform: 'translateX(-50%)', width: 190, height: 40, borderRadius: 20, background: '#0a0a0a', border: '2px solid #3a0e14', display: 'flex', alignItems: 'center', paddingLeft: 16}}>
				<span style={{width: 12, height: 12, borderRadius: 6, background: '#ff2d3d'}} />
			</span>
		) : null}
		<span style={{display: 'flex', alignItems: 'center', gap: 8}}>
			<span style={{letterSpacing: -2}}>▂▄▆</span>
			<span>◠</span>
			<span style={{background: '#ff3b3b', borderRadius: 6, padding: '0 6px', fontSize: 17, lineHeight: '24px'}}>{batterie}</span>
		</span>
	</div>
);

/** Écran noir de l'appli : 1) analyse (texte tapé, icône, barre verte) ; 2) « Tes résultats ». */
const Chargement: React.FC<{lignes: string[]; lignes2: string[]; f: number; dur: number}> = ({lignes, lignes2, f, dur}) => {
	const bascule = Math.round(dur * 0.62);
	const phase2 = f >= bascule;
	const t = phase2 ? f - bascule : f;
	const txt = (phase2 ? lignes2 : lignes).join('\n');
	const n = Math.min(txt.length, Math.floor(t * txt.length / ((phase2 ? dur - bascule : bascule) * 0.8)));
	const L = '#c6f23a';
	return (
		<div style={{position: 'absolute', inset: 0, background: '#000', fontFamily: 'Inter, sans-serif', color: '#fff'}}>
			<BarreEtat heure={phase2 ? '7:38' : '7:37'} />
			<div style={{display: 'flex', alignItems: 'center', marginTop: 14, padding: '0 26px'}}>
				<div style={{width: 46, height: 46, borderRadius: 23, background: '#1d1d1f', textAlign: 'center', lineHeight: '44px', fontSize: 24}}>←</div>
				{phase2 ? <div style={{flex: 1, height: 5, marginLeft: 20, borderRadius: 3, background: '#333'}}><div style={{width: '85%', height: '100%', background: L, borderRadius: 3}} /></div> : null}
			</div>
			{phase2 ? <div style={{textAlign: 'center', marginTop: 34, fontSize: 40, fontWeight: 700}}>Tes résultats</div> : null}
			<div style={{position: 'absolute', top: phase2 ? 250 : 470 - Math.min(6, Math.ceil(txt.slice(0, n).length / 22)) * 26, left: 30, right: 30, textAlign: 'center', fontSize: 36, fontWeight: 700, lineHeight: 1.45, whiteSpace: 'pre-wrap'}}>
				{txt.slice(0, n)}|
			</div>
			{!phase2 ? (
				<>
					<div style={{position: 'absolute', top: 720, left: '50%', marginLeft: -42, width: 84, height: 84, borderRadius: 42, background: '#16200a', color: L, fontSize: 40, textAlign: 'center', lineHeight: '84px'}}>↗</div>
					<div style={{position: 'absolute', top: 913, left: 90, right: 90, height: 9, borderRadius: 4, background: '#333'}}>
						<div style={{width: `${Math.min(100, (f / bascule) * 100)}%`, height: '100%', borderRadius: 4, background: L}} />
					</div>
				</>
			) : (
				<div style={{position: 'absolute', bottom: 60, left: 40, right: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
					<span style={{fontSize: 28, color: '#aaa'}}>‹ Retour</span>
					<span style={{background: L, color: '#111', fontSize: 30, fontWeight: 700, borderRadius: 44, padding: '24px 64px'}}>Continuer ›</span>
				</div>
			)}
			<div style={{position: 'absolute', bottom: 14, left: '50%', marginLeft: -90, width: 180, height: 7, borderRadius: 4, background: '#fff'}} />
		</div>
	);
};

/** Petit bandeau gris qui « bugue » en haut de l'écran (batterie / barre d'état), avec décalages de couleur. */
const Glitch: React.FC<{f: number}> = ({f}) => {
	const r = (k: number) => Math.abs(Math.sin(f * 12.9898 + k * 78.233) * 43758.5453) % 1;
	const jx = Math.round(r(1) * 10), jy = Math.round(r(2) * 4);
	const plein = 0.9;
	const bloc = (couleur: string, dx: number, dy: number, op: number) => (
		<div style={{position: 'absolute', left: dx, top: dy, width: '100%', height: '100%', opacity: op, mixBlendMode: 'screen'}}>
			<div style={{position: 'absolute', inset: 0, border: `4px solid ${couleur}`, borderRadius: 4}} />
			<div style={{position: 'absolute', left: 6, top: 6, bottom: 6, width: `${plein * 100}%`, background: couleur, opacity: 0.7, backgroundImage: 'radial-gradient(rgba(0,0,0,.35) 1.5px, transparent 1.6px)', backgroundSize: '9px 9px'}} />
		</div>
	);
	return (
		<div style={{position: 'absolute', inset: 0, transform: `translate(${jx}px, ${jy}px)`}}>
			{bloc('#9a9a9a', 0, 0, 1)}
			{bloc('#2bd17a', -6 - jx / 2, 3, 0.55)}
			{bloc('#e0407a', 6 + jx / 2, -3, 0.45)}
			{r(3) > 0.4 ? <div style={{position: 'absolute', left: `${r(4) * 70}%`, top: '30%', width: '30%', height: '18%', background: '#ddd'}} /> : null}
		</div>
	);
};

/** Carte « Taille projetée » : courbe qui monte jusqu'à la taille prédite. */
const Courbe: React.FC<{c: NonNullable<Cfg['courbe']>; f: number}> = ({c, f}) => {
	const ages = [10, 10, 11, 12, 12, 13, 14, 14, 15, 16, 16, 17, 18, 18, 19];
	const ticks = [c.vers, c.vers - 9, c.vers - 18, c.vers - 27, c.vers - 36];
	const pts = Array.from({length: 40}, (_, i) => {
		const t = i / 39;
		const v = 1 / (1 + Math.exp(-(t - 0.45) * 9));
		return `${120 + t * 600},${600 - v * 450}`;
	}).join(' ');
	return (
		<div style={{position: 'absolute', inset: 0, background: '#000', fontFamily: 'Inter, sans-serif', color: '#fff'}}>
			<div style={{position: 'absolute', left: 48, top: 60, fontSize: 40, fontWeight: 700}}>Taille projetée</div>
			<svg width={783} height={1000} style={{position: 'absolute', left: 0, top: 0}}>
				{ticks.map((v, i) => <text key={i} x={70} y={160 + i * 118} fill="#aaa" fontSize={22}>{v}</text>)}
				<polyline points={pts} fill="none" stroke="#d8f36a" strokeWidth={5} />
				{ages.map((a, i) => <text key={i} x={118 + i * 41} y={740} fill="#ccc" fontSize={20}>{a}</text>)}
				<rect x={90} y={900} width={260} height={10} rx={5} fill="#333" />
				<rect x={90} y={900} width={190} height={10} rx={5} fill="#c6f23a" />
			</svg>
			<div style={{position: 'absolute', left: 140, top: 925, fontSize: 30, fontWeight: 700, color: '#c6f23a'}}>{c.fait}</div>
			<div style={{position: 'absolute', right: 50, top: 920, fontSize: 30, fontWeight: 600}}>Plus grand que <b style={{color: '#c6f23a'}}>{c.plusGrand}</b></div>
		</div>
	);
};

/** Écran « Profil » plein cadre. */
const Profil: React.FC<{p: NonNullable<Cfg['profil']>}> = ({p}) => {
	const L = '#c6f23a';
	const kv = (k: string, v: string) => (<div><div style={{fontSize: 26, color: '#8e8e93'}}>{k}</div><div style={{fontSize: 38, marginBottom: 18}}>{v}</div></div>);
	const fam = (k: string, v: string) => (
		<div style={{flex: 1, background: '#1c1c1e', borderRadius: 22, padding: '28px 0', textAlign: 'center'}}>
			<div style={{fontSize: 52, color: L}}>🧍</div><div style={{fontSize: 28, color: '#8e8e93'}}>{k}</div><div style={{fontSize: 36}}>{v}</div>
		</div>
	);
	return (
		<div style={{position: 'absolute', inset: 0, background: '#000', fontFamily: 'Inter, sans-serif', color: '#fff', padding: '0 40px'}}>
			<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '40px 30px 0', fontSize: 36, fontWeight: 700}}><span>5:51 ▮</span><span style={{display: 'flex', gap: 12, alignItems: 'center'}}><span style={{letterSpacing: -3}}>▂▄▆</span><span>◠</span><span style={{background: '#ff3b3b', borderRadius: 9, padding: '0 9px', fontSize: 26, lineHeight: '36px'}}>18</span></span></div>
			<div style={{position: 'relative', textAlign: 'center', fontSize: 46, fontWeight: 700, margin: '44px 0 34px'}}><span style={{position: 'absolute', left: 10, fontWeight: 400}}>‹</span>Profil</div>
			<div style={{background: '#1c1c1e', borderRadius: 30, padding: '40px 40px 34px', display: 'flex', flexWrap: 'wrap'}}>
				<div style={{width: 230, height: 230, borderRadius: 115, background: '#26331a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 120, color: L, marginRight: 60}}>👤</div>
				<div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 40}}>
					{kv('Taille', p.taille)}{kv('Poids', p.poids)}{kv('Âge', p.age)}{kv('Sexe', 'Homme')}
				</div>
				<div style={{width: '100%', textAlign: 'center', marginTop: 20}}><span style={{border: `3px solid ${L}`, borderRadius: 40, padding: '10px 40px', fontSize: 30, color: L}}>Réinitialiser</span></div>
			</div>
			<div style={{fontSize: 40, fontWeight: 700, margin: '60px 0 26px'}}>Famille</div>
			<div style={{display: 'flex', gap: 34}}>{fam('Mère', p.mere)}{fam('Père', p.pere)}</div>
			<div style={{fontSize: 40, fontWeight: 700, margin: '60px 0 26px'}}>Préférences</div>
			<div style={{background: '#1c1c1e', borderRadius: 22, padding: '30px', fontSize: 34, color: '#8e8e93', display: 'flex', justifyContent: 'space-between'}}><span>Unité de taille</span><span style={{color: L}}>Centimètres</span></div>
			<div style={{background: '#1c1c1e', borderRadius: 22, padding: '30px', fontSize: 34, color: '#8e8e93', display: 'flex', justifyContent: 'space-between', marginTop: 18}}><span>Unité de poids</span><span style={{color: L}}>Kilogrammes</span></div>
			<div style={{fontSize: 40, fontWeight: 700, margin: '50px 0 0'}}>Réglages</div>
			<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 190, background: '#1c1c1e', display: 'flex', justifyContent: 'space-around', alignItems: 'center', fontSize: 28, color: '#8e8e93'}}>
				<span>Accueil</span><span>Stats</span><span>Posture</span><span>Habitudes</span>
			</div>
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
	const cam: Cfg['cameras'][number] = at(cfg.cameras) ?? {a: 0, z: 1};
	const nb = cfg.noirBlanc.some((x) => f >= R(x.de) && f < R(x.a));
	return (
		<AbsoluteFill style={{background: '#000'}}>
			<Audio src={staticFile(`episodes/${episode}/voice/voix.wav`)} />
			<AbsoluteFill style={{filter: nb ? 'grayscale(1) contrast(1.1)' : undefined}}>
				<AbsoluteFill style={{transform: `translate(${cam.x ?? 0}px, ${cam.y ?? 0}px) scale(${cam.z})`, transformOrigin: '540px 800px'}}>
					<Mur />
					<Perso f={f} amp={amp} expr={expr} geste={geste} cote={!!cam.cote} />
				</AbsoluteFill>
			</AbsoluteFill>
				{cfg.inserts.map((ins, i) => {
					const s = R(ins.de), e = R(ins.a);
					return (
						<Sequence key={i} from={s} durationInFrames={e - s}>
							<Carte ins={{...ins, image: ins.image && `episodes/${episode}/${ins.image}`}} start={s} dur={e - s} cfg={cfg} />
						</Sequence>
					);
				})}
			<SousTitres tl={timeline} accent={cfg.accent} />
			{cfg.sons.map((s, i) => <Sfx key={i} at={R(s.a)} name={s.son} volume={s.volume ?? 0.22} />)}
		</AbsoluteFill>
	);
};
