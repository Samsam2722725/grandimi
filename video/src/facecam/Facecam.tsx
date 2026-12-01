import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, CalculateMetadataFunction, cancelRender, continueRender, delayRender, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import {DashboardGrandimi, DashCam, DashData, DashPop} from '../episode/Dashboard';

/*
 * Style « facecam animée » (vidéo v9) : personnage dessiné qui réagit sur les mots forts, sous-titres mot par mot
 * (chiffres et mots clés en orange), zooms de 9 % sur les mots clés, téléphone avec le site Grandimi, fond teal
 * avec règle graduée, fin qui reboucle sur l'accroche.
 * Un épisode = public/episodes/<id>/ (timeline.json + voice/voix.wav) + facecam.json (hook, donnees).
 * npx remotion render Facecam out/x.mp4 --props='{"episode":"yanis-54"}'
 */

const FPS = 30;
const OR = '#ff5a1f';
const FONT = "'Poppins', 'Inter', sans-serif";

type Mot = {w: string; f: number};
type LigneT = {id: string; from: number; duration: number; words: Mot[]};
type Timeline = {totalFrames: number; lines: LigneT[]};
type Config = {hook: string[]; hookOrange?: string[]; donnees: DashData};

export type FacecamProps = {episode: string; timeline?: Timeline; config?: Config};

export const calculateFacecamMetadata: CalculateMetadataFunction<FacecamProps> = async ({props}) => {
	const timeline: Timeline = await fetch(staticFile(`episodes/${props.episode}/timeline.json`)).then((r) => r.json());
	const config: Config = await fetch(staticFile(`episodes/${props.episode}/facecam.json`)).then((r) => r.json());
	return {durationInFrames: timeline.totalFrames, fps: FPS, props: {...props, timeline, config}};
};

const usePoppins = () => {
	const [handle] = useState(() => delayRender('Police Poppins'));
	useEffect(() => {
		const fonts = [
			new FontFace('Poppins', `url(${staticFile('fonts/poppins-latin-700-normal.woff2')})`, {weight: '700'}),
			new FontFace('Poppins', `url(${staticFile('fonts/poppins-latin-800-normal.woff2')})`, {weight: '800'}),
		];
		Promise.all(fonts.map((f) => f.load()))
			.then((loaded) => {
				loaded.forEach((f) => document.fonts.add(f));
				continueRender(handle);
			})
			.catch((e) => cancelRender(e));
	}, [handle]);
};

/** Mots affichés : ponctuation retirée, « % » et « cm » rattachés au chiffre qui les précède. */
type MotAff = {txt: string; a: number; cle: boolean; ligne: string};
const construireMots = (t: Timeline): MotAff[] => {
	const out: MotAff[] = [];
	for (const l of t.lines) {
		for (const m of l.words) {
			const txt = m.w.replace(/^[«"(]+|[,.;:!?»")]+$/g, '');
			if (!txt) continue;
			if ((txt === '%' || txt === 'cm') && out.length) {
				out[out.length - 1].txt += ` ${txt}`;
				continue;
			}
			const cle = /\d/.test(txt) || /^grandimi(\.com)?$/i.test(txt) || /^maximales$/i.test(txt) || /^potentiel$/i.test(txt);
			out.push({txt, a: m.f, cle, ligne: l.id});
		}
	}
	return out;
};

const motActif = (mots: MotAff[], f: number) => {
	let i = -1;
	for (let k = 0; k < mots.length; k++) {
		if (mots[k].a <= f) i = k;
		else break;
	}
	return i;
};

/** Règle graduée verticale (les chiffres montent avec le temps, comme une croissance). */
const Regle: React.FC<{cote: 'g' | 'd'; f: number}> = ({cote, f}) => {
	const pas = 46;
	const decal = (f * 0.5) % (pas * 5);
	const items = [];
	for (let i = -6; i < 46; i++) {
		const y = i * pas + decal;
		const n = 190 - i + 5 * Math.floor(((f * 0.5) / (pas * 5)));
		const gros = i % 5 === 0;
		items.push(
			<div key={i} style={{position: 'absolute', top: y, [cote === 'g' ? 'left' : 'right']: 0, display: 'flex', flexDirection: cote === 'g' ? 'row' : 'row-reverse', alignItems: 'center', gap: 8, opacity: 0.42}}>
				<div style={{width: gros ? 46 : 26, height: 3, background: '#9fd2dc'}} />
				{gros && <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 26, color: '#bfe3ea'}}>{n}</div>}
			</div>
		);
	}
	return <>{items}</>;
};

/** Personnage : bouche qui parle, sursaut + sourcils + grands yeux sur les mots forts. */
const Perso: React.FC<{parle: boolean; f: number; reaction: number}> = ({parle, f, reaction}) => {
	const bouche = parle ? 0.3 + 0.55 * Math.abs(Math.sin(f * 0.85)) : 0.06;
	const yeux = 1 + 0.32 * reaction;
	const sourcils = -16 * reaction;
	const saut = -26 * reaction;
	const clign = f % 96 > 92 ? 0.12 : 1;
	return (
		<svg width={560} height={600} viewBox="0 0 400 430" style={{overflow: 'visible', transform: `translateY(${saut}px)`}}>
			<defs>
				<linearGradient id="hood" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#9db2c6" />
					<stop offset="1" stopColor="#566d83" />
				</linearGradient>
			</defs>
			{/* corps */}
			<path d="M30 430 C30 340 80 305 200 300 C320 305 370 340 370 430 Z" fill="url(#hood)" />
			<path d="M140 308 C150 345 250 345 260 308 L255 290 L145 290 Z" fill="#b97d55" />
			<path d="M120 318 C160 352 240 352 280 318" stroke="#4a6076" strokeWidth="7" fill="none" strokeLinecap="round" />
			{/* oreilles */}
			<circle cx="82" cy="190" r="26" fill="#b97d55" />
			<circle cx="318" cy="190" r="26" fill="#b97d55" />
			{/* tête */}
			<ellipse cx="200" cy="180" rx="122" ry="128" fill="#c98f63" />
			{/* cheveux bouclés */}
			{[[110, 82, 42], [150, 62, 46], [200, 54, 48], [250, 62, 46], [292, 84, 42], [92, 118, 34], [308, 120, 34], [170, 96, 36], [232, 96, 36]].map(([x, y, r], i) => (
				<circle key={i} cx={x} cy={y} r={r} fill="#3b2418" />
			))}
			{/* sourcils */}
			<path d={`M128 ${142 + sourcils} Q158 ${128 + sourcils} 186 ${142 + sourcils}`} stroke="#2a1a11" strokeWidth="9" fill="none" strokeLinecap="round" />
			<path d={`M214 ${142 + sourcils} Q242 ${128 + sourcils} 272 ${142 + sourcils}`} stroke="#2a1a11" strokeWidth="9" fill="none" strokeLinecap="round" />
			{/* yeux */}
			<ellipse cx="156" cy="176" rx={25 * yeux} ry={26 * yeux * clign} fill="#fff" />
			<ellipse cx="244" cy="176" rx={25 * yeux} ry={26 * yeux * clign} fill="#fff" />
			<circle cx="160" cy="178" r={10.5 * yeux} fill="#1b1b1b" opacity={clign} />
			<circle cx="248" cy="178" r={10.5 * yeux} fill="#1b1b1b" opacity={clign} />
			<circle cx="164" cy="173" r="3.4" fill="#fff" opacity={clign} />
			<circle cx="252" cy="173" r="3.4" fill="#fff" opacity={clign} />
			{/* nez */}
			<path d="M200 190 Q190 214 204 218" stroke="#9c6844" strokeWidth="6" fill="none" strokeLinecap="round" />
			{/* bouche */}
			<ellipse cx="200" cy="252" rx={36 - bouche * 6} ry={5 + 30 * bouche} fill="#6a1f1f" />
			<path d={`M${164 + bouche * 6} ${248 - 2 * bouche} Q200 ${244 + 6 * bouche} ${236 - bouche * 6} ${248 - 2 * bouche}`} stroke="#fff" strokeWidth="9" fill="none" strokeLinecap="round" opacity={0.95 * (1 - bouche * 0.4)} />
		</svg>
	);
};

const Telephone: React.FC<{cfg: Config; f: number; dec: number}> = ({cfg, f, dec}) => {
	const cams: DashCam[] = dec >= 0 ? [] : [];
	return <>{cams.length ? null : null}</>;
};
void Telephone;

const ancre = (t: Timeline, id: string, mot?: number) => {
	const l = t.lines.find((x) => x.id === id);
	if (!l) throw new Error(`ligne introuvable : ${id}`);
	return mot === undefined ? l.from : l.words[mot]?.f ?? l.from;
};

export const Facecam: React.FC<FacecamProps> = ({episode, timeline, config}) => {
	usePoppins();
	const f = useCurrentFrame();
	if (!timeline || !config) return null;
	const mots = construireMots(timeline);
	const i = motActif(mots, f);
	const mot = i >= 0 ? mots[i] : null;
	const parle = Boolean(mot) && f - mots[i].a < 22;

	// Phases : accroche (personnage au centre) → téléphone → fin qui reboucle.
	const tPhone = ancre(timeline, 'stats');
	const tFin = ancre(timeline, 'com');
	const sp = (a: number) => spring({frame: f - a, fps: FPS, config: {damping: 15, stiffness: 150, mass: 0.7}});
	const versPhone = sp(tPhone);
	const versFin = sp(tFin);
	const phone = versPhone * (1 - versFin);

	// Réaction et zoom sur les mots clés.
	let reaction = 0;
	let zoom = 0;
	for (const m of mots) {
		if (!m.cle) continue;
		const d = f - m.a;
		if (d >= 0 && d < 16) reaction = Math.max(reaction, interpolate(d, [0, 3, 16], [0, 1, 0], {easing: Easing.out(Easing.quad)}));
		if (d >= 0 && d < 15) zoom = Math.max(zoom, interpolate(d, [0, 6, 15], [0, 1, 0], {easing: Easing.inOut(Easing.quad)}));
	}
	const echelle = 1 + 0.09 * zoom;

	// Caméra et pops du dashboard (en images absolues, ancrées sur les mots).
	const c = (id: string, mot: number, cx: number, cy: number, z: number): DashCam => ({f: ancre(timeline, id, mot), cx, cy, z, d: 10, courbe: 'doux'});
	const idx = (id: string, rx: RegExp) => Math.max(0, timeline.lines.find((l) => l.id === id)!.words.findIndex((w) => rx.test(w.w)));
	const cams: DashCam[] = [
		c('age', idx('age', /^\d.*m\d+/), 0.3, 0.18, 1.9),
		c('predit', idx('predit', /^\d.*m\d+/), 0.7, 0.18, 1.9),
		c('habitudes', idx('habitudes', /^\d.*m\d+/), 0.5, 0.29, 1.55),
		c('pct', idx('pct', /^\d/), 0.5, 0.66, 1.6),
		c('fini', idx('fini', /^\d/), 0.7, 0.79, 1.9),
		{f: tFin, cx: 0.5, cy: 0.5, z: 1, d: 8, courbe: 'doux'},
	];
	const pop = (ligne: DashPop['ligne'], id: string, rx: RegExp): DashPop => {
		const a = ancre(timeline, id, idx(id, rx));
		return {ligne, a, d: 6, fin: a + 26, dFin: 6, echelle: 1.1};
	};
	const pops: DashPop[] = [
		pop('actuelle', 'age', /^\d.*m\d+/),
		pop('predite', 'predit', /^\d.*m\d+/),
		pop('optimiser', 'optim', /^3$/),
		pop('rang', 'pct', /^\d/),
		pop('croissance', 'fini', /^\d/),
	];

	// Sons : pop sur chaque mot clé, whoosh à chaque changement de scène.
	const sons: {a: number; fichier: string; vol: number}[] = [
		...mots.filter((m) => m.cle).map((m) => ({a: m.a, fichier: 'pop.wav', vol: 0.32})),
		{a: tPhone, fichier: 'whoosh.wav', vol: 0.4},
		{a: tFin, fichier: 'whoosh.wav', vol: 0.4},
	];

	const rect = (v: number, a: number, b: number) => a + (b - a) * v;
	const persoX = rect(phone, 260, 6);
	const persoY = rect(phone, 640, 890);
	const persoS = rect(phone, 1, 0.66);
	const hookY = rect(phone, 0, -320);
	const hookVisible = 1 - phone;

	const hookTxt = (mot: string) => (config.hookOrange ?? []).includes(mot.toUpperCase());

	return (
		<AbsoluteFill style={{background: '#06182e', overflow: 'hidden', fontFamily: FONT}}>
			<Audio src={staticFile(`episodes/${episode}/voice/voix.wav`)} />
			{sons.map((s, k) => (
				<Sequence key={k} from={s.a} durationInFrames={30}>
					<Audio src={staticFile(`sfx/${s.fichier}`)} volume={s.vol} />
				</Sequence>
			))}
			<AbsoluteFill style={{transform: `scale(${echelle})`, transformOrigin: '50% 55%'}}>
				<AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 60% at 50% 48%, #0f7078 0%, #0a3d56 45%, #06182e 100%)'}} />
				<Regle cote="g" f={f} />
				<Regle cote="d" f={f} />

				{/* accroche (haut) */}
				<div style={{position: 'absolute', top: 170, left: 40, right: 40, textAlign: 'center', transform: `translateY(${hookY}px)`, opacity: hookVisible, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 18px'}}>
					{config.hook.map((w, k) => (
						<span key={k} style={{fontSize: 74, fontWeight: 800, lineHeight: 1.12, color: hookTxt(w) ? OR : '#fff', textShadow: '0 4px 14px rgba(0,0,0,0.55)'}}>
							{w}
						</span>
					))}
				</div>

				{/* personnage */}
				<div style={{position: 'absolute', left: persoX, top: persoY, transform: `scale(${persoS})`, transformOrigin: '0 0'}}>
					<Perso parle={parle} f={f} reaction={reaction} />
				</div>

				{/* téléphone */}
				<div
					style={{
						position: 'absolute',
						left: 548,
						top: 420,
						width: 484,
						height: 842,
						borderRadius: 54,
						background: '#0b0b0d',
						boxShadow: '0 24px 60px rgba(0,0,0,0.55), inset 0 0 0 3px #2a2a2e',
						transform: `translateX(${(1 - phone) * 700}px)`,
						opacity: phone > 0.01 ? 1 : 0,
						overflow: 'hidden',
					}}
				>
					<div style={{position: 'absolute', left: 12, top: 12, width: 460, height: 818, borderRadius: 44, overflow: 'hidden'}}>
						<div style={{width: 1080, height: 1920, transformOrigin: '0 0', transform: `scale(${460 / 1080})`}}>
							<DashboardGrandimi d={config.donnees} cams={cams} pops={pops} fleches={[]} url="grandimi.com" pageY={0} urlDecale={-64} navTraits navHaut={1685} />
						</div>
					</div>
				</div>

				{/* pastille du site (fin) */}
				<div style={{position: 'absolute', left: 0, right: 0, top: 1120 + (1 - versFin) * 60, display: 'flex', justifyContent: 'center', opacity: versFin}}>
					<div style={{background: OR, color: '#fff', fontSize: 56, fontWeight: 800, padding: '16px 40px', borderRadius: 28, boxShadow: '0 10px 30px rgba(0,0,0,0.4)'}}>🔗 grandimi.com</div>
				</div>
			</AbsoluteFill>

			{/* sous-titres : un mot à la fois */}
			{mot && (
				<div style={{position: 'absolute', left: 0, right: 0, top: rect(phone, 1262, 1318), textAlign: 'center'}}>
					<span
						style={{
							fontSize: mot.cle ? 108 : 92,
							fontWeight: 800,
							color: mot.cle ? OR : '#fff',
							textShadow: '0 5px 16px rgba(0,0,0,0.65)',
							display: 'inline-block',
							transform: `scale(${1 + 0.18 * Math.max(0, 1 - (f - mot.a) / 6)})`,
						}}
					>
						{mot.txt}
					</span>
				</div>
			)}
		</AbsoluteFill>
	);
};
