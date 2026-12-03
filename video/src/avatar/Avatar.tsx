import React, {useEffect, useState} from 'react';
import {
	AbsoluteFill, Audio, CalculateMetadataFunction, cancelRender, continueRender, delayRender, Easing, interpolate,
	OffthreadVideo, random, Sequence, spring, staticFile, useCurrentFrame,
} from 'remotion';
import {Perso, PoseCle} from './Perso';

// Format « présentateur cartoon + phrase karaoké + cartes » (référence : references/skill-claude-avatar).
// Données : public/avatar/<video>/timeline.json (voix, phrases, temps de chaque mot) et rushes/.

const FPS = 30;
const FOND = '#efedea';
const NOIR = '#1a1a1a';
const ROUGE = '#d9343a';
const ORANGE = '#ff6a2b';
const VERT = '#22a55a';
const SANS = "'Inter', sans-serif";
const SERIF = "'Instrument Serif', serif";
const TAMPON = "'Anton', sans-serif";
const MONO = "'JetBrains Mono', monospace";

type Mot = {w: string; key: boolean; t: number};
type Phrase = {id: string; start: number; end: number; words: Mot[]};
type Timeline = {fps: number; duree: number; phrases: Phrase[]};
export type AvatarProps = {video: string; timeline?: Timeline};

export const calculateAvatarMetadata: CalculateMetadataFunction<AvatarProps> = async ({props}) => {
	const timeline: Timeline = await fetch(staticFile(`avatar/${props.video}/timeline.json`)).then((r) => r.json());
	return {durationInFrames: Math.ceil((timeline.duree + 0.5) * FPS), fps: FPS, props: {...props, timeline}};
};

const usePolices = () => {
	const [h] = useState(() => delayRender('Polices'));
	useEffect(() => {
		const fonts = [
			new FontFace('Instrument Serif', `url(${staticFile('fonts/instrument-serif-latin-400-italic.woff2')})`, {style: 'italic'}),
			new FontFace('Anton', `url(${staticFile('fonts/anton-latin-400-normal.woff2')})`),
			new FontFace('JetBrains Mono', `url(${staticFile('fonts/jetbrains-mono-latin-500-normal.woff2')})`),
		];
		Promise.all(fonts.map((f) => f.load()))
			.then((l) => {
				l.forEach((f) => document.fonts.add(f));
				continueRender(h);
			})
			.catch((e) => cancelRender(e));
	}, [h]);
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// ---------- Bandeau ----------
const BANDEAU: Record<string, [string, string, string]> = {
	resultat: ['01 · le résultat', 'TAILLE', '+5 CM'],
	rappel: ['02 · le rappel', 'PARTIE', '2'],
	aujourdhui: ['03 · comment j’ai fait', 'SITE', '?'],
	site: ['04 · le site', 'SITE', 'GRANDIMI'],
	debut: ['05 · le questionnaire', 'ÉTAPE', '1/5'],
	reve: ['05 · taille de rêve', 'OBJECTIF', '1M85'],
	infos: ['05 · les infos', 'ÉTAPE', '2/5'],
	parents: ['05 · les parents', 'ÉTAPE', '3/5'],
	posture: ['06 · séance posture', 'ÉTAPE', '4/5'],
	etirements: ['06 · les étirements', 'IMPORTANCE', '80 %'],
	routine: ['07 · ta routine', 'ÉTAPE', '5/5'],
	fin: ['08 · le résultat', 'TAILLE', '+5 CM'],
};

const Bandeau: React.FC<{id: string}> = ({id}) => {
	const [g, d, v] = BANDEAU[id] ?? ['', '', ''];
	return (
		<div style={{position: 'absolute', top: 66, left: 60, right: 60, display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 24, color: '#9a9590', letterSpacing: 1}}>
			<span>// {g}</span>
			<span>
				{d} <span style={{color: ROUGE, fontWeight: 700}}>{v}</span>
			</span>
		</div>
	);
};

// ---------- Phrase karaoké ----------
type Ecran = {mots: Mot[]; debut: number};
const decoupe = (p: Phrase): Ecran[] => {
	const out: Ecran[] = [];
	let cur: Mot[] = [];
	let n = 0;
	for (const m of p.words) {
		if (cur.length && n + m.w.length + 1 > 58) {
			out.push({mots: cur, debut: cur[0].t});
			cur = [];
			n = 0;
		}
		cur.push(m);
		n += m.w.length + 1;
		if (n > 26 && /[.?!]$/.test(m.w)) {
			out.push({mots: cur, debut: cur[0].t});
			cur = [];
			n = 0;
		}
	}
	if (cur.length) out.push({mots: cur, debut: cur[0].t});
	out[0].debut = p.start;
	return out;
};

const Karaoke: React.FC<{ecrans: Ecran[]; t: number; fin: number}> = ({ecrans, t, fin}) => {
	let i = 0;
	while (i + 1 < ecrans.length && ecrans[i + 1].debut - 0.05 <= t) i++;
	const e = ecrans[i];
	const finEcran = i + 1 < ecrans.length ? ecrans[i + 1].debut - 0.05 : fin;
	const sortie = interpolate(t, [finEcran - 0.1, finEcran], [0, 1], clamp);
	const prochain = e.mots.findIndex((m) => m.t > t);
	return (
		<div style={{position: 'absolute', top: 130, left: 60, right: 60, fontFamily: SANS, fontWeight: 700, fontSize: 60, lineHeight: 1.22, color: NOIR, opacity: 1 - sortie, filter: `blur(${sortie * 10}px)`}}>
			{e.mots.map((m, k) => {
				const p = interpolate(t, [m.t, m.t + 0.17], [0, 1], clamp);
				const vu = t >= m.t;
				const apercu = k === prochain;
				if (!vu && !apercu) return <span key={k} style={{opacity: 0}}>{m.w} </span>;
				const style: React.CSSProperties = m.key
					? {fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400, fontSize: 70, color: ROUGE}
					: {color: NOIR};
				return (
					<span key={k} style={{...style, display: 'inline-block', marginRight: 15, opacity: vu ? 0.3 + 0.7 * p : 0.22, filter: `blur(${vu ? (1 - p) * 9 : 1.5}px)`}}>
						{m.w}
					</span>
				);
			})}
		</div>
	);
};

// ---------- Fond ----------
const ETOILES = Array.from({length: 16}, (_, i) => ({
	x: random(`ex${i}`) * 1080, y: 330 + random(`ey${i}`) * 1000, s: 10 + random(`es${i}`) * 14,
	c: ['#f2b8c0', '#f5d66a', '#2a2a2a', '#f2b8c0'][i % 4], ph: random(`ep${i}`) * 6,
}));
const Fond: React.FC<{t: number}> = ({t}) => (
	<AbsoluteFill style={{background: FOND}}>
		<div style={{position: 'absolute', left: 140 + Math.sin(t * 0.4) * 60, top: 700, width: 520, height: 420, borderRadius: '50%', background: '#f6c9cf', filter: 'blur(120px)', opacity: 0.6}} />
		<div style={{position: 'absolute', left: 480 + Math.cos(t * 0.35) * 60, top: 820, width: 480, height: 420, borderRadius: '50%', background: '#c9daf5', filter: 'blur(120px)', opacity: 0.6}} />
		{ETOILES.map((e, i) => {
			const o = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + e.ph));
			return (
				<svg key={i} style={{position: 'absolute', left: e.x, top: e.y, opacity: o}} width={e.s} height={e.s} viewBox="-10 -10 20 20">
					<path d="M0 -10 Q1 -1 10 0 Q1 1 0 10 Q-1 1 -10 0 Q-1 -1 0 -10Z" fill={e.c} />
				</svg>
			);
		})}
	</AbsoluteFill>
);

// ---------- Briques ----------
const Pop: React.FC<{f: number; at: number; style: React.CSSProperties; children: React.ReactNode; rot?: number}> = ({f, at, style, children, rot = 0}) => {
	const s = spring({frame: f - at, fps: FPS, config: {damping: 12, stiffness: 200, mass: 0.6}});
	const flou = interpolate(f - at, [0, 6], [12, 0], clamp);
	if (f < at) return null;
	return (
		<div style={{position: 'absolute', ...style, transform: `translate(-50%, -50%) scale(${0.85 + 0.15 * s}) rotate(${rot}deg)`, opacity: interpolate(f - at, [0, 4], [0, 1], clamp), filter: `blur(${flou}px)`}}>
			{children}
		</div>
	);
};

const carte: React.CSSProperties = {background: '#fff', borderRadius: 30, border: `3px solid ${NOIR}`, boxShadow: '0 18px 40px rgba(0,0,0,0.12)'};
const carteNoire: React.CSSProperties = {background: '#141416', borderRadius: 30, boxShadow: '0 18px 40px rgba(0,0,0,0.25)', color: '#fff'};

const Tampon: React.FC<{noir: string; rouge: string; taille?: number}> = ({noir, rouge, taille = 104}) => (
	<div style={{fontFamily: TAMPON, fontSize: taille, whiteSpace: 'nowrap', letterSpacing: 1, textAlign: 'center'}}>
		<span style={{color: NOIR}}>{noir} </span>
		<span style={{color: ROUGE, borderBottom: `7px solid ${ROUGE}`}}>{rouge}</span>
	</div>
);

const Badge: React.FC<{texte: string; sous?: string; couleur?: string}> = ({texte, sous, couleur = ROUGE}) => (
	<div style={{background: couleur, color: '#fff', borderRadius: 18, padding: '14px 30px', fontFamily: TAMPON, fontSize: 76, lineHeight: 1, textAlign: 'center', boxShadow: '0 10px 0 rgba(0,0,0,0.18)', border: '4px solid #fff'}}>
		{texte}
		{sous && <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 22, marginTop: 6, letterSpacing: 2}}>{sous}</div>}
	</div>
);

const Lien: React.FC = () => (
	<div style={{background: ORANGE, color: '#fff', borderRadius: 999, padding: '18px 40px', fontFamily: SANS, fontWeight: 800, fontSize: 52, whiteSpace: 'nowrap', boxShadow: '0 12px 30px rgba(255,106,43,0.35)'}}>
		🔗 grandimi.com
	</div>
);

const Tape: React.FC<{texte: string; f: number; at: number; vitesse?: number}> = ({texte, f, at, vitesse = 1.4}) => {
	const n = Math.max(0, Math.min(texte.length, Math.floor((f - at) / vitesse)));
	const curseur = Math.floor(f / 8) % 2 === 0;
	return (
		<span>
			{texte.slice(0, n)}
			<span style={{color: ROUGE, opacity: curseur ? 1 : 0}}>|</span>
		</span>
	);
};

const Objection: React.FC<{num: number; titre: string; texte: string; f: number; at: number}> = ({num, titre, texte, f, at}) => (
	<div style={{...carte, width: 820, padding: '24px 34px', position: 'relative'}}>
		<div style={{display: 'inline-flex', gap: 10, alignItems: 'center', background: NOIR, color: '#fff', borderRadius: 8, padding: '4px 12px', fontFamily: MONO, fontSize: 22, fontWeight: 700}}>
			<span style={{background: '#fff', color: NOIR, borderRadius: 4, padding: '0 7px'}}>{num}</span>
			{titre}
		</div>
		<div style={{fontFamily: MONO, fontSize: 20, color: '#b3aea8', marginTop: 10}}>tu tapes…</div>
		<div style={{fontFamily: SANS, fontWeight: 700, fontSize: 46, color: NOIR, marginTop: 4, minHeight: 56}}>
			<Tape texte={texte} f={f} at={at} />
		</div>
		<div style={{position: 'absolute', right: 34, top: 34, fontFamily: TAMPON, fontSize: 90, color: '#d9d5d0', transform: 'rotate(10deg)'}}>?</div>
	</div>
);

const Telephone: React.FC<{src: string; debut: number; fin: number; duree: number; largeur?: number; lent?: boolean}> = ({src, debut, fin, duree, largeur = 420, lent}) => {
	const rate = lent ? 0.5 : Math.min(3, Math.max(0.5, (fin - debut) / Math.max(0.5, duree)));
	const h = largeur / 0.555;
	return (
		<div style={{width: largeur + 28, height: h + 28, borderRadius: 64, background: '#0c0c0e', padding: 14, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative'}}>
			<div style={{width: largeur, height: h, borderRadius: 52, overflow: 'hidden', background: '#000'}}>
				<OffthreadVideo src={staticFile(src)} startFrom={Math.round(debut * FPS)} playbackRate={rate} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
			</div>
			<div style={{position: 'absolute', top: 26, left: '50%', transform: 'translateX(-50%)', width: 120, height: 32, borderRadius: 20, background: '#0c0c0e'}} />
		</div>
	);
};

const Compteur: React.FC<{f: number; at: number; de: number; a: number}> = ({f, at, de, a}) => {
	const p = interpolate(f, [at, at + 30], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const v = Math.round(de + (a - de) * p);
	return (
		<div style={{...carteNoire, width: 760, padding: '40px 50px'}}>
			<div style={{fontFamily: MONO, fontSize: 24, color: '#8d8a86'}}>// ma taille · grandimi</div>
			<div style={{display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 10}}>
				<span style={{fontFamily: SANS, fontWeight: 800, fontSize: 170, color: p >= 1 ? '#ff5a5f' : '#fff', fontVariantNumeric: 'tabular-nums'}}>{v}</span>
				<span style={{fontFamily: SANS, fontWeight: 700, fontSize: 60, color: '#bdbab6'}}>cm</span>
			</div>
			<div style={{height: 14, borderRadius: 7, background: '#2a2a2e', marginTop: 16, overflow: 'hidden'}}>
				<div style={{width: `${60 + 30 * p}%`, height: '100%', background: `linear-gradient(90deg, ${ORANGE}, #ff5a5f)`}} />
			</div>
		</div>
	);
};

const Confettis: React.FC<{f: number; at: number; x: number; y: number}> = ({f, at, x, y}) => {
	const d = f - at;
	if (d < 0 || d > 45) return null;
	return (
		<>
			{Array.from({length: 26}, (_, i) => {
				const ang = random(`ca${i}${at}`) * Math.PI * 2;
				const v = 9 + random(`cv${i}${at}`) * 14;
				const px = x + Math.cos(ang) * v * d;
				const py = y + Math.sin(ang) * v * d + 0.55 * d * d;
				return (
					<div key={i} style={{position: 'absolute', left: px, top: py, width: 14, height: 8, background: ['#e8303a', '#f5c518', '#1a1a1a', '#22a55a'][i % 4], transform: `rotate(${d * 20 + i * 40}deg)`, opacity: interpolate(d, [30, 45], [1, 0], clamp)}} />
				);
			})}
		</>
	);
};

const Trame: React.FC<{f: number}> = ({f}) => {
	// trame de points noirs qui balaie l'écran en diagonale (~0,5 s)
	if (f < 0 || f > 16) return null;
	const p = f / 16;
	const cols = 22;
	const rows = 40;
	const pas = 1080 / cols;
	const pts: React.ReactNode[] = [];
	for (let r = 0; r < rows; r++)
		for (let c = 0; c < cols; c++) {
			const d = (c / cols + (1 - r / rows)) / 2; // 0 en bas à gauche → 1 en haut à droite
			const front = 1.4 - p * 2.6; // le front passe de droite-haut à gauche-bas
			const k = Math.max(0, 1 - Math.abs(d - front) * 2.2);
			const rad = pas * 0.62 * Math.min(1, k * 1.6);
			if (rad > 0.5) pts.push(<circle key={`${r}-${c}`} cx={c * pas + pas / 2} cy={r * (1920 / rows) + 24} r={rad} fill="#0d0d0d" />);
		}
	return (
		<svg style={{position: 'absolute', inset: 0}} width={1080} height={1920}>
			{pts}
		</svg>
	);
};

// ---------- Scènes ----------
type SceneP = {f: number; T: (mot: string, n?: number) => number; dur: number};
let VIDEO = 'grandimi-5cm';
const R = (n: number) => `avatar/${VIDEO}/rushes/onboarding-${n}.mp4`;
const CX = 540;

const SCENES: Record<string, React.FC<SceneP>> = {
	resultat: ({f, T}) => (
		<>
			<Pop f={f} at={0} style={{left: CX, top: 760}}>
				<Compteur f={f} at={T('5cm')} de={175} a={180} />
			</Pop>
			<Pop f={f} at={T('5cm') + 26} style={{left: 850, top: 560}} rot={8}>
				<Badge texte="+5 CM" sous="EN 1 MOIS ½" />
			</Pop>
			<Confettis f={f} at={T('5cm') + 26} x={850} y={560} />
		</>
	),
	rappel: ({f, T}) => (
		<>
			<Pop f={f} at={0} style={{left: CX, top: 800}}>
				<div style={{...carteNoire, width: 400, height: 700, borderRadius: 56, border: '12px solid #0c0c0e', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30, background: 'linear-gradient(160deg,#2a2440,#14141a)'}}>
					<div style={{fontFamily: TAMPON, fontSize: 70, color: '#fff'}}>PARTIE 1</div>
					<div style={{width: 120, height: 120, borderRadius: '50%', background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60}}>▶</div>
					<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 40, color: '#fff', background: ROUGE, padding: '6px 18px', borderRadius: 10}}>+5 cm ?!</div>
				</div>
			</Pop>
			<Pop f={f} at={T('précédente')} style={{left: 800, top: 520}} rot={-6}>
				<Badge texte="DÉJÀ VU" sous="VIDÉO PRÉCÉDENTE" couleur={NOIR} />
			</Pop>
		</>
	),
	aujourdhui: ({f, T}) => (
		<>
			<Pop f={f} at={Math.min(4, T('comment'))} style={{left: CX, top: 470}}>
				<Tampon noir="COMMENT" rouge="J’AI FAIT" />
			</Pop>
			<Pop f={f} at={T('quel')} style={{left: CX, top: 800}}>
				<div style={{...carte, width: 860, padding: '30px 36px', display: 'flex', alignItems: 'center', gap: 22}}>
					<span style={{fontSize: 48}}>🔍</span>
					<span style={{fontFamily: SANS, fontWeight: 700, fontSize: 52, color: NOIR}}>
						<Tape texte="quel site ?" f={f} at={T('quel')} vitesse={2} />
					</span>
				</div>
			</Pop>
			<Pop f={f} at={T('montre')} style={{left: CX, top: 1050}}>
				<div style={{fontFamily: MONO, fontSize: 30, color: '#8d8a86'}}>↓ je vous montre</div>
			</Pop>
		</>
	),
	site: ({f, T}) => (
		<>
			<Pop f={f} at={8} style={{left: CX, top: 480}}>
				<Tampon noir="LE" rouge="SITE" />
			</Pop>
			<Pop f={f} at={T('Grandimi')} style={{left: CX, top: 820}}>
				<div style={{width: 760, height: 360, borderRadius: 40, background: `linear-gradient(135deg, ${ORANGE}, #ff3d5a)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 30px 60px rgba(255,90,60,0.35)'}}>
					<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 130, color: '#fff', letterSpacing: -3}}>Grandimi</div>
					<div style={{fontFamily: MONO, fontSize: 28, color: 'rgba(255,255,255,0.85)', marginTop: 6}}>atteins ta taille maximale</div>
				</div>
			</Pop>
			<Pop f={f} at={T('Grandimi') + 8} style={{left: CX, top: 1100}}>
				<Lien />
			</Pop>
			<Confettis f={f} at={T('Grandimi')} x={CX} y={700} />
		</>
	),
	debut: ({f, T, dur}) => (
		<>
			<Pop f={f} at={0} style={{left: CX, top: 800}}>
				<Telephone src={R(1)} debut={0} fin={4.4} duree={dur / FPS} largeur={400} />
			</Pop>
			<Pop f={f} at={T('questionnaire')} style={{left: 820, top: 520}} rot={6}>
				<Badge texte="QUESTIONNAIRE" sous="ÉTAPE 1" couleur={NOIR} />
			</Pop>
		</>
	),
	reve: ({f, T}) => (
		<>
			<Pop f={f} at={0} style={{left: CX, top: 500}}>
				<Objection num={1} titre="TAILLE DE RÊVE" texte="quelle taille plus tard ?" f={f} at={4} />
			</Pop>
			<Pop f={f} at={T('plus', 0) + 6} style={{left: CX, top: 960}}>
				<Telephone src={R(3)} debut={20.5} fin={21.6} duree={1} largeur={330} lent />
			</Pop>
			<Pop f={f} at={T('1m85')} style={{left: 830, top: 880}} rot={7}>
				<Badge texte="1M85" sous="MON OBJECTIF" />
			</Pop>
			<Confettis f={f} at={T('1m85')} x={830} y={880} />
		</>
	),
	infos: ({f, T, dur}) => {
		const items = ['Taille & poids', 'Pointure', 'Objectifs', 'Sport'];
		const debut = T('informations');
		return (
			<>
				<Pop f={f} at={0} style={{left: 330, top: 800}}>
					<Telephone src={R(1)} debut={4.4} fin={13.8} duree={dur / FPS} largeur={380} />
				</Pop>
				{items.map((it, i) => (
					<Pop key={it} f={f} at={debut + i * 12} style={{left: 800, top: 560 + i * 120}}>
						<div style={{...carte, width: 420, padding: '18px 24px', display: 'flex', alignItems: 'center', gap: 16, fontFamily: SANS, fontWeight: 700, fontSize: 34}}>
							<span style={{width: 40, height: 40, borderRadius: '50%', background: VERT, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26}}>✓</span>
							{it}
						</div>
					</Pop>
				))}
				<Pop f={f} at={T('compliqué.')} style={{left: 800, top: 1080}} rot={-5}>
					<Badge texte="FACILE" sous="RIEN DE COMPLIQUÉ" couleur={VERT} />
				</Pop>
			</>
		);
	},
	parents: ({f, T, dur}) => (
		<>
			<Pop f={f} at={0} style={{left: 360, top: 800}}>
				<Telephone src={R(2)} debut={4} fin={13.5} duree={dur / FPS} largeur={380} />
			</Pop>
			<Pop f={f} at={T('Taille')} style={{left: 810, top: 560}}>
				<div style={{...carte, width: 420, padding: '22px 26px', fontFamily: SANS, fontWeight: 700, fontSize: 32}}>
					<div style={{fontFamily: MONO, fontSize: 20, color: '#8d8a86'}}>// parents</div>
					<div style={{marginTop: 8}}>👨 Papa · 185 cm</div>
					<div>👩 Maman · 165 cm</div>
				</div>
			</Pop>
			<Pop f={f} at={T('connais', 1)} style={{left: 810, top: 860}} rot={-6}>
				<div style={{background: ORANGE, color: '#fff', borderRadius: 999, padding: '20px 36px', fontFamily: SANS, fontWeight: 800, fontSize: 40, boxShadow: '0 12px 0 rgba(0,0,0,0.15)'}}>Je ne sais pas ✓</div>
			</Pop>
		</>
	),
	posture: ({f, T}) => {
		const jours = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
		const repos = [1, 3, 6];
		const tRepos = T('repos');
		const tEti = T('étirements.');
		return (
			<>
				<Pop f={f} at={T('séance')} style={{left: CX, top: 470}}>
					<Tampon noir="SÉANCE" rouge="POSTURE" taille={96} />
				</Pop>
				<Pop f={f} at={2} style={{left: CX, top: 850}}>
					<div style={{...carte, width: 900, padding: '30px 30px'}}>
						<div style={{fontFamily: MONO, fontSize: 22, color: '#8d8a86', marginBottom: 18}}>// ta semaine</div>
						<div style={{display: 'flex', gap: 12}}>
							{jours.map((j, i) => {
								const estRepos = repos.includes(i);
								const at = estRepos ? tRepos + repos.indexOf(i) * 5 : tEti + i * 3;
								const on = f >= at;
								const s = spring({frame: f - at, fps: FPS, config: {damping: 10, stiffness: 220}});
								return (
									<div key={i} style={{flex: 1, height: 260, borderRadius: 20, background: on ? (estRepos ? '#dedad5' : ORANGE) : '#f3f1ee', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0', transform: `scale(${on ? 0.9 + 0.1 * s : 1})`}}>
										<span style={{fontFamily: SANS, fontWeight: 800, fontSize: 36, color: on && !estRepos ? '#fff' : NOIR}}>{j}</span>
										<span style={{fontSize: 44, opacity: on ? 1 : 0}}>{estRepos ? '😴' : '🧘'}</span>
										<span style={{fontFamily: MONO, fontSize: 15, color: on && !estRepos ? '#fff' : '#6b6762', opacity: on ? 1 : 0}}>{estRepos ? 'repos' : 'étire.'}</span>
									</div>
								);
							})}
						</div>
					</div>
				</Pop>
			</>
		);
	},
	etirements: ({f, T}) => {
		const at = T('80%');
		const p = interpolate(f, [at, at + 24], [0, 0.8], {...clamp, easing: Easing.out(Easing.cubic)});
		const r = 150;
		const c = Math.PI * r;
		return (
			<>
				<Pop f={f} at={0} style={{left: CX, top: 800}}>
					<div style={{...carte, width: 700, padding: '36px 40px', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
						<div style={{fontFamily: MONO, fontSize: 22, color: '#8d8a86', alignSelf: 'flex-start'}}>// importance des étirements</div>
						<svg width={380} height={220} viewBox="-190 -180 380 220" style={{marginTop: 20}}>
							<path d={`M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0`} stroke="#eceae6" strokeWidth={34} fill="none" strokeLinecap="round" />
							<path d={`M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0`} stroke={ROUGE} strokeWidth={34} fill="none" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} />
							<text x={0} y={-20} textAnchor="middle" fontFamily="Inter" fontWeight={800} fontSize={78} fill={ROUGE}>{Math.round(p * 100)}%</text>
						</svg>
					</div>
				</Pop>
				<Pop f={f} at={T('rien')} style={{left: 830, top: 520}} rot={8}>
					<Badge texte="N°1" sous="RIEN DE PLUS IMPORTANT" />
				</Pop>
			</>
		);
	},
	routine: ({f, T, dur}) => {
		const items = ['Sommeil', 'Posture', 'Étirements', 'Nutrition', 'Sport'];
		const at = T('routine');
		return (
			<>
				<Pop f={f} at={0} style={{left: 330, top: 800}}>
					<Telephone src={R(4)} debut={5} fin={20.6} duree={dur / FPS} largeur={380} />
				</Pop>
				<Pop f={f} at={at} style={{left: 800, top: 820}}>
					<div style={{...carteNoire, width: 440, padding: '26px 28px'}}>
						<div style={{fontFamily: MONO, fontSize: 20, color: '#8d8a86', marginBottom: 12}}>// ta routine de A à Z</div>
						{items.map((it, i) => {
							const ok = f >= at + 8 + i * 7;
							return (
								<div key={it} style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: SANS, fontWeight: 700, fontSize: 32, padding: '9px 0', color: ok ? '#fff' : '#77736f'}}>
									<span style={{width: 34, height: 34, borderRadius: '50%', background: ok ? VERT : 'transparent', border: ok ? 'none' : '3px solid #55524e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22}}>{ok ? '✓' : ''}</span>
									{it}
								</div>
							);
						})}
					</div>
				</Pop>
				<Pop f={f} at={T('Z,')} style={{left: CX, top: 450}}>
					<Tampon noir="DE A" rouge="À Z" />
				</Pop>
			</>
		);
	},
	fin: ({f, T}) => (
		<>
			<Pop f={f} at={0} style={{left: CX, top: 700}}>
				<Compteur f={f} at={2} de={175} a={180} />
			</Pop>
			<Pop f={f} at={T('5cm,')} style={{left: 850, top: 500}} rot={8}>
				<Badge texte="+5 CM" />
			</Pop>
			<Confettis f={f} at={T('5cm,')} x={850} y={500} />
			<Pop f={f} at={T('voilà.') - 6} style={{left: CX, top: 1060}}>
				<Lien />
			</Pop>
		</>
	),
};


// ---------- Plans : le vrai écran du site au mot prononcé (logique de la v9 de l'utilisateur) ----------
type Plan =
	| {at: [string, string, number?]; type: 'tel'; n: number; debut: number; fin: number; cadre?: number}
	| {at: [string, string, number?]; type: 'pov' | 'site' | 'quatre'};
const PLANS: Plan[] = [
	{at: ['resultat', ''], type: 'pov'},
	{at: ['site', ''], type: 'site'},
	{at: ['debut', ''], type: 'tel', n: 1, debut: 0, fin: 3.6},
	{at: ['reve', 'Quelle'], type: 'tel', n: 3, debut: 20.8, fin: 21.6},
	{at: ['infos', 'Après'], type: 'tel', n: 1, debut: 9.3, fin: 11.2},
	{at: ['infos', 'informations'], type: 'tel', n: 1, debut: 5.0, fin: 9.2},
	{at: ['infos', 'franchement'], type: 'tel', n: 1, debut: 11.3, fin: 13.9},
	{at: ['parents', 'Taille'], type: 'tel', n: 2, debut: 4.0, fin: 12.4},
	{at: ['posture', 'séance'], type: 'tel', n: 1, debut: 9.8, fin: 10.9, cadre: 0.61},
	{at: ['posture', 'va'], type: 'tel', n: 4, debut: 15.0, fin: 18.0},
	{at: ['etirements', ''], type: 'tel', n: 3, debut: 5.25, fin: 11.4},
	{at: ['etirements', 'genre'], type: 'tel', n: 3, debut: 11.5, fin: 18.5},
	{at: ['etirements', 'genre', 1], type: 'quatre'},
	{at: ['routine', ''], type: 'tel', n: 4, debut: 5.25, fin: 20.6},
	{at: ['fin', ''], type: 'pov'},
];

const Plans: React.FC<{phrases: Phrase[]; frame: number; fin: number}> = ({phrases, frame, fin}) => {
	const starts = PLANS.map((pl) => {
		const ph = phrases.find((q) => q.id === pl.at[0])!;
		if (!pl.at[1]) return Math.round(ph.start * FPS);
		const hits = ph.words.filter((w) => w.w.startsWith(pl.at[1]));
		const w = hits[Math.min(pl.at[2] ?? 0, hits.length - 1)];
		return Math.round((w ? w.t - 0.08 : ph.start) * FPS);
	});
	const ends = starts.map((s, i) => (i + 1 < starts.length ? starts[i + 1] : Math.ceil((fin + 0.5) * FPS)));
	// début de chaque série de plans téléphone (le téléphone n'entre qu'une fois par série)
	const serie = PLANS.map((pl, i) => {
		let k = i;
		while (k > 0 && PLANS[k - 1].type === 'tel' && pl.type === 'tel') k--;
		return starts[k];
	});
	return (
		<>
			{PLANS.map((pl, i) => {
				const from = starts[i];
				const dur = ends[i] - from;
				if (dur <= 0) return null;
				const f = frame - from;
				const finSerie = pl.type !== 'tel' || i + 1 >= PLANS.length || PLANS[i + 1].type !== 'tel';
				const sortie = finSerie ? interpolate(f, [dur - 4, dur], [0, 1], clamp) : 0;
				let contenu: React.ReactNode = null;
				if (pl.type === 'tel') {
					const fs = frame - serie[i];
					const rate = Math.min(3.5, Math.max(0.15, (pl.fin - pl.debut) / (dur / FPS)));
					const h = 440 / 0.555;
					const ent = spring({frame: fs, fps: FPS, config: {damping: 13, stiffness: 190, mass: 0.6}});
					contenu = (
						<div style={{position: 'absolute', left: CX, top: 790, transform: `translate(-50%, -50%) scale(${0.85 + 0.15 * ent})`, opacity: interpolate(fs, [0, 4], [0, 1], clamp), filter: `blur(${interpolate(fs, [0, 6], [12, 0], clamp)}px)`}}>
							<div style={{width: 468, height: h + 28, borderRadius: 66, background: '#0c0c0e', padding: 14, boxShadow: '0 30px 60px rgba(0,0,0,0.25)', position: 'relative'}}>
								<div style={{width: 440, height: h, borderRadius: 54, overflow: 'hidden', background: '#000', position: 'relative'}}>
									<OffthreadVideo src={staticFile(R(pl.n))} startFrom={Math.round(pl.debut * FPS)} playbackRate={rate} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
									{pl.cadre !== undefined && f > 8 && (
										<div style={{position: 'absolute', left: '7%', width: '86%', top: `${pl.cadre * 100 - 4}%`, height: '8%', borderRadius: 40, border: `6px solid ${ORANGE}`, boxShadow: `0 0 ${20 + 10 * Math.sin(f / 3)}px ${ORANGE}`, transform: `scale(${spring({frame: f - 8, fps: FPS, config: {damping: 8}})})`}} />
									)}
								</div>
							</div>
						</div>
					);
				} else if (pl.type === 'pov') {
					contenu = (
						<Pop f={f} at={0} style={{left: CX, top: 700}}>
							<div style={{textAlign: 'center', width: 940}}>
								<div style={{fontFamily: MONO, fontSize: 30, color: '#8d8a86', marginBottom: 14}}>POV :</div>
								<div style={{fontFamily: TAMPON, fontSize: 112, lineHeight: 1.08, color: NOIR}}>
									J’AI PRIS <span style={{color: ROUGE}}>+5 CM</span>
									<br />
									EN <span style={{color: ROUGE, borderBottom: `7px solid ${ROUGE}`}}>1 MOIS ET DEMI</span>
								</div>
								{i === PLANS.length - 1 && (
									<div style={{display: 'flex', justifyContent: 'center', marginTop: 50}}>
										<Lien />
									</div>
								)}
							</div>
							<Confettis f={f} at={4} x={470} y={0} />
						</Pop>
					);
				} else if (pl.type === 'site') {
					contenu = (
						<>
							<Pop f={f} at={0} style={{left: CX, top: 470}}>
								<Tampon noir="LE" rouge="SITE" />
							</Pop>
							<Pop f={f} at={4} style={{left: CX, top: 800}}>
								<div style={{width: 760, height: 330, borderRadius: 40, background: `linear-gradient(135deg, ${ORANGE}, #ff3d5a)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 30px 60px rgba(255,90,60,0.35)'}}>
									<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 130, color: '#fff', letterSpacing: -3}}>Grandimi</div>
								</div>
								<div style={{display: 'flex', justifyContent: 'center', marginTop: 40}}>
									<Lien />
								</div>
							</Pop>
						</>
					);
				} else {
					contenu = (
						<Pop f={f} at={Math.round((phrases.find((q) => q.id === 'etirements')!.words.find((w) => w.w.startsWith('80'))!.t * FPS) - from)} style={{left: CX, top: 760}}>
							<div style={{fontFamily: TAMPON, fontSize: 300, color: ROUGE, lineHeight: 1, whiteSpace: 'nowrap'}}>80 %</div>
						</Pop>
					);
				}
				return (
					<Sequence key={i} from={from} durationInFrames={dur}>
						<AbsoluteFill style={{opacity: 1 - sortie, filter: `blur(${sortie * 12}px)`}}>{contenu}</AbsoluteFill>
					</Sequence>
				);
			})}
		</>
	);
};

// ---------- Poses (mot de la phrase → pose) ----------
const POSES_PHRASE: Record<string, [string, string][]> = {
	resultat: [['', 'index'], ['5cm', 'victoire']],
	rappel: [['', 'poitrine'], ['précédente', 'montreG']],
	aujourdhui: [['', 'ouvert'], ['comment', 'index'], ['site.', 'montre'], ['montre', 'explique']],
	site: [['', 'montre'], ['Grandimi.', 'leves']],
	debut: [['', 'montreG'], ['questionnaire.', 'index']],
	reve: [['', 'indexG'], ['moi', 'poitrine'], ['1m85', 'victoire'], ['pareil.', 'ouvert']],
	infos: [['', 'montreG'], ['informations', 'explique'], ['franchement', 'ouvert'], ['compliqué.', 'content']],
	parents: [['', 'montre'], ['si', 'ouvert'], ['connais', 'indexG']],
	posture: [['', 'ouvert'], ['séance', 'index'], ['déterminer', 'explique'], ['étirements.', 'montre']],
	etirements: [['', 'poitrine'], ['rien', 'index'], ['genre', 'ouvert'], ['80%', 'victoire']],
	routine: [['', 'montreG'], ['routine', 'leves'], ['comme', 'poitrine']],
	fin: [['', 'poitrine'], ['5cm,', 'victoire'], ['voilà.', 'content']],
};

export const Avatar: React.FC<AvatarProps> = ({video, timeline}) => {
	VIDEO = video;
	usePolices();
	const frame = useCurrentFrame();
	if (!timeline) return null;
	const t = frame / FPS;
	const phrases = timeline.phrases;
	let pi = 0;
	while (pi + 1 < phrases.length && phrases[pi + 1].start <= t) pi++;
	const ph = phrases[pi];

	// poses : toutes les clés de toutes les phrases
	const cles: PoseCle[] = [];
	phrases.forEach((p) => {
		(POSES_PHRASE[p.id] ?? [['', 'repos']]).forEach(([mot, pose]) => {
			const m = mot ? p.words.find((w) => w.w.startsWith(mot)) : undefined;
			cles.push({t: m ? m.t - 0.1 : p.start, pose});
		});
	});
	cles.sort((a, b) => a.t - b.t);

	// bouche : ouverte pendant les mots
	const tous = phrases.flatMap((p) => p.words.map((w, i) => ({t: w.t, fin: i + 1 < p.words.length ? p.words[i + 1].t : p.end})));
	const cur = tous.find((w) => t >= w.t && t < w.fin - 0.03);
	const parle = cur ? 0.35 + 0.65 * Math.abs(Math.sin((t - cur.t) * Math.PI * 6)) : 0;

	const trames = ['debut', 'fin'];
	return (
		<AbsoluteFill style={{background: FOND, overflow: 'hidden'}}>
			<Fond t={t} />
			<Plans phrases={phrases} frame={frame} fin={timeline.duree} />
			<Bandeau id={ph.id} />
			<Karaoke ecrans={decoupe(ph)} t={t} fin={ph.end + 0.04} />
			<div style={{position: 'absolute', left: 0, top: 1250}}>
				<div style={{position: 'absolute', left: 290, top: 640, width: 500, height: 60, borderRadius: '50%', background: 'radial-gradient(rgba(0,0,0,0.15), transparent 70%)'}} />
				<Perso t={t} cles={cles} parle={parle} />
			</div>
			{trames.map((id) => {
				const p = phrases.find((q) => q.id === id);
				return p ? <Trame key={id} f={frame - Math.round(p.start * FPS) + 8} /> : null;
			})}
			<Audio src={staticFile(`avatar/${video}/voice/voix.wav`)} />
			{trames.map((id) => {
				const p = phrases.find((q) => q.id === id);
				return p ? (
					<Sequence key={`w${id}`} from={Math.max(0, Math.round(p.start * FPS) - 8)}>
						<Audio src={staticFile('sfx/whoosh.wav')} volume={0.22} />
					</Sequence>
				) : null;
			})}
		</AbsoluteFill>
	);
};
