import { segments } from "./segments";
import { tracks } from "./tracks";

function manifest(
	url: string,
	{ audio, video }: { audio?: string; video?: string },
) {
	const files = new Map<string, string>();
	const list = ["#EXTM3U", "#EXT-X-VERSION:7"];
	const audioPath = "https://audio.invalid/main.m3u8";
	const videoPath = "https://video.invalid/main.m3u8";

	if (audio && video) {
		files.set(audioPath, audio);
		list.push(
			`#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="sound",NAME="Audio",DEFAULT=YES,AUTOSELECT=YES,URI="${audioPath}"`,
		);
	}

	if (video) {
		files.set(videoPath, video);
		list.push(
			`#EXT-X-STREAM-INF:BANDWIDTH=1${audio ? ',AUDIO="sound"' : ""}`,
			videoPath,
		);
		files.set(url, list.join("\n"));
	} else if (audio) {
		files.set(url, audio);
	}

	return files;
}

export function variants(url: string, text: string) {
	const { root, period, seconds, audio, videos } = tracks(text);
	const [best] = videos;
	const video = best?.group
		? segments([root, period, best.group, best.rep], { url, seconds })
		: undefined;

	if (!audio.length) {
		return video
			? [{ title: "オリジナル", files: manifest(url, { video }) }]
			: [];
	}

	return audio.flatMap(({ language, group, rep }) => {
		if (!group) {
			return [];
		}

		const sound = segments([root, period, group, rep], { url, seconds });

		return [
			{ title: language.label, files: manifest(url, { audio: sound, video }) },
		];
	});
}
