import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, Easing, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Ballon, Clown, Cousin, Garcon, Humeur, Operateur} from './Persos';
import {Confettis, DecorFoire, H, W, Wagon} from './Foire';

/* Plan test : fête foraine (voix 7,6 s → 30,4 s), recopie du découpage de l'original (6 s → 25 s). */
const FPS = 30;
const DEBUT = 7.6;
export const PLAN_TEST_DUREE = Math.round((30.4 - DEBUT) * FPS);

type Cam = {a: number; cx: number; cy: number; s: number; flou?: number};
// début (temps voix), centre caméra dans le monde, zoom, flou du décor
const PLANS: [Cam, Cam][] = [
	[{a: 7.6, cx: 800, cy: 1560, s: 0.8}, {a: 9.9, cx: 820, cy: 1560, s: 0.86}],
	[{a: 9.9, cx: 640, cy: 1580, s: 1.05}, {a: 11.4, cx: 660, cy: 1560, s: 1.1}],
	[{a: 11.4, cx: 720, cy: 1430, s: 1.55, flou: 8}, {a: 12.5, cx: 720, cy: 1420, s: 1.62, flou: 8}],
	[{a: 12.5, cx: 430, cy: 1600, s: 1.7}, {a: 16.6, cx: 430, cy: 1580, s: 1.85}],
	[{a: 16.6, cx: 700, cy: 1560, s: 1.0}, {a: 18.3, cx: 700, cy: 1560, s: 1.05}],
	[{a: 18.3, cx: 860, cy: 1580, s: 0.92}, {a: 21.2, cx: 860, cy: 1560, s: 0.98}],
	[{a: 21.2, cx: 720, cy: 1440, s: 1.65, flou: 8}, {a: 24.4, cx: 720, cy: 1430, s: 1.8, flou: 8}],
	[{a: 24.4, cx: 760, cy: 1580, s: 0.85}, {a: 27.3, cx: 760, cy: 1560, s: 0.9}],
	[{a: 27.3, cx: 820, cy: 1500, s: 1.3, flou: 5}, {a: 30.4, cx: 820, cy: 1480, s: 1.4, flou: 5}],
];

const camera = (t: number) => {
	const p = PLANS.find(([d, f]) => t >= d.a && t < f.a) ?? PLANS[PLANS.length - 1];
	const [d, f] = p;
	const k = Easing.inOut(Easing.ease)(Math.min(1, Math.max(0, (t - d.a) / (f.a - d.a))));
	return {cx: d.cx + (f.cx - d.cx) * k, cy: d.cy + (f.cy - d.cy) * k, s: d.s + (f.s - d.s) * k, flou: d.flou ?? 0};
};

const lin = (t: number, a: number, b: number, v0: number, v1: number) =>
	interpolate(t, [a, b], [v0, v1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.ease)});

const usePoppins = () => {
	const [h] = useState(() => delayRender('Poppins'));
	useEffect(() => {
		const f = new FontFace('Poppins', `url(${staticFile('fonts/poppins-latin-800-normal.woff2')})`, {weight: '800'});
		f.load()
			.then((l) => {
				document.fonts.add(l);
				continueRender(h);
			})
			.catch(cancelRender);
	}, [h]);
};

const SOLY = 2000;

export const PlanTest: React.FC = () => {
	usePoppins();
	const [mots, setMots] = useState<[string, number][] | null>(null);
	const [h] = useState(() => delayRender('mots'));
	useEffect(() => {
		fetch(staticFile('anime/garcon-petit/mots.json'))
			.then((r) => r.json())
			.then((m) => {
				setMots(m);
				continueRender(h);
			})
			.catch(cancelRender);
	}, [h]);

	const frame = useCurrentFrame();
	const t = DEBUT + frame / FPS;
	const cam = camera(t);

	// garçon : arrive sous le bras du clown (16,6 → 17,6)
	const gx = lin(t, 16.6, 17.6, 900, 700);
	const marche = t > 16.6 && t < 17.6 ? (t - 16.6) * 14 : 0;
	const clin = (t * 10) % 37 < 1.2;
	let humeur: Humeur = 'neutre';
	if (t > 9.9 && t < 12.5) humeur = 'neutre';
	if (t > 16.6 && t < 21.2) humeur = 'determine';
	if (t > 22.6) humeur = 'triste';
	if (t > 23.7) humeur = 'fache';
	if (t > 27.3) humeur = 'fache';
	const regard = t > 18.3 && t < 21.2 ? 1 : t > 24.6 && t < 27.3 ? -1 : 0;

	// opérateur : entre (18,3 → 19,7), lève la règle (19,8 → 20,6), repart à 24,4
	const ox = t < 24.4 ? lin(t, 18.3, 19.7, 1750, 1010) : lin(t, 24.4, 25.6, 1010, 1800);
	const omarche = (t > 18.3 && t < 19.7) || (t > 24.4 && t < 25.6) ? t * 12 : 0;
	const obras = t < 24.4 ? lin(t, 19.8, 20.6, 15, 97) : 15;

	// cousin : à droite, passe sous le bras (24,6 → 26,9) et part vers le manège
	const cx = t < 24.6 ? 1120 : lin(t, 24.6, 27.0, 1120, -300);
	const cmarche = t > 24.6 && t < 27.0 ? t * 13 : 0;
	const ballonChezGarcon = t > 24.7;

	const sujets = (
		<>
			<Clown x={430} y={SOLY} />
			<Cousin x={cx} y={SOLY} echelle={1.18} pas={cmarche} humeur="content" cligne={(t * 10 + 13) % 41 < 1.2} brasD={ballonChezGarcon ? -8 : -30} />
			{!ballonChezGarcon && <Ballon x={cx + 120} y={SOLY - 470} t={t} />}
			<Garcon
				x={gx}
				y={SOLY}
				echelle={1.18}
				pas={marche}
				humeur={humeur}
				cligne={clin}
				tremble={t * 10}
				regard={regard}
				brasD={ballonChezGarcon ? -30 : -8}
			/>
			{ballonChezGarcon && <Ballon x={gx + 125} y={SOLY - 470} t={t} />}
			<Operateur x={ox} y={SOLY} echelle={1.15} brasD={obras} pas={omarche} regle={t > 19.8 && t < 24.4} humeur={t > 21.2 ? 'neutre' : 'neutre'} />
		</>
	);

	const monde = (enfant: React.ReactNode, flou: number) => (
		<svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', filter: flou ? `blur(${flou}px)` : undefined}}>
			<g transform={`translate(540,960) scale(${cam.s}) translate(${-cam.cx},${-cam.cy})`}>{enfant}</g>
		</svg>
	);

	const mot = mots?.filter(([, a]) => a <= t).pop();
	const motVisible = mot && t - mot[1] < 1.2 ? mot : null;
	const pop = motVisible ? Math.min(1, (t - motVisible[1]) * 12) : 1;

	return (
		<AbsoluteFill style={{background: '#fde3c3'}}>
			<Audio src={staticFile('anime/garcon-petit/voix.wav')} startFrom={Math.round(DEBUT * FPS)} />
			{monde(
				<>
					<DecorFoire t={t} />
					<Wagon p={((t - 7.6) / 6) % 1} />
				</>,
				cam.flou,
			)}
			{monde(
				<>
					<Confettis t={t} />
					{sujets}
				</>,
				0,
			)}
			{motVisible && (
				<div
					style={{
						position: 'absolute',
						top: 1180,
						width: '100%',
						textAlign: 'center',
						fontFamily: 'Poppins',
						fontWeight: 800,
						fontSize: 78,
						color: '#fff',
						WebkitTextStroke: '9px #000',
						paintOrder: 'stroke fill',
						transform: `scale(${0.8 + 0.2 * pop})`,
						textShadow: '0 4px 0 rgba(0,0,0,.35)',
					}}
				>
					{motVisible[0].replace(/[«»]/g, '')}
				</div>
			)}
		</AbsoluteFill>
	);
};
export {W, H};
