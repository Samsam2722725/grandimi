import {Composition} from 'remotion';
import {calculateTexteAnimeMetadata, TexteAnime, TexteAnimeProps} from './texte-anime/TexteAnime';
import {calculateEpisodeMetadata, Episode, EpisodeProps} from './episode/Episode';
import {Video} from './Video';
import {calculateFacecamMetadata, Facecam, FacecamProps} from './facecam/Facecam';
import timeline from './timeline.json';

export const Root: React.FC = () => (
	<>
		<Composition
			id="Croissance"
			component={Video}
			durationInFrames={timeline.totalFrames}
			fps={timeline.fps}
			width={1080}
			height={1920}
		/>
		{/* Un épisode du format « prédiction à partir de vos commentaires ».
		    npx remotion render Episode out/partie-6.mp4 --props='{"episode":"partie-6"}' */}
		<Composition
			id="Episode"
			component={Episode}
			calculateMetadata={calculateEpisodeMetadata}
			defaultProps={{episode: 'partie-5'} as EpisodeProps}
			durationInFrames={1}
			fps={30}
			width={1080}
			height={1920}
		/>
		{/* Texte animé mot par mot (« 2 raisons », « signes »…) : public/textes/<video>/.
		    npx remotion render TexteAnime out/x.mp4 --props='{"video":"deux-raisons"}' */}
		<Composition
			id="TexteAnime"
			component={TexteAnime}
			calculateMetadata={calculateTexteAnimeMetadata}
			defaultProps={{video: 'deux-raisons'} as TexteAnimeProps}
			durationInFrames={1}
			fps={30}
			width={1080}
			height={1920}
		/>
		{/* Style « facecam animée » (v9) : npx remotion render Facecam out/x.mp4 --props='{"episode":"yanis-54"}' */}
		<Composition
			id="Facecam"
			component={Facecam}
			calculateMetadata={calculateFacecamMetadata}
			defaultProps={{episode: 'yanis-54'} as FacecamProps}
			durationInFrames={1}
			fps={30}
			width={1080}
			height={1920}
		/>
	</>
);
