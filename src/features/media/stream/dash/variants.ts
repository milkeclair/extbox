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
	const sound = audio?.group
		? segments([root, period, audio.group, audio.rep], { url, seconds })
		: undefined;

	if (!videos.length && sound) {
		return [{ title: "音声", files: manifest(url, { audio: sound }) }];
	}

	return videos.flatMap(({ rep, group, quality }) => {
		if (!group) {
			return [];
		}

		const video = segments([root, period, group, rep], { url, seconds });
		const { height, rate } = quality;
		const kilo = 1000;
		const title = [
			height && `${height}p`,
			rate && `${Math.round(rate / kilo)} kbps`,
		]
			.filter(Boolean)
			.join(" ");

		return [
			{
				title: title || "オリジナル",
				files: manifest(url, { audio: sound, video }),
			},
		];
	});
}
