import { segments } from "./segments";

function elapsed(value: string) {
	const parts = /^PT(?:(\d+)H)?(?:(\d+)M)?([\d.]+S)?$/.exec(value);
	const minute = 60;

	if (!parts) {
		return 0;
	}

	return (
		Number(parts[1] ?? 0) * minute ** 2 +
		Number(parts[2] ?? 0) * minute +
		Number.parseFloat(parts[3] ?? "0")
	);
}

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
	const doc = new DOMParser().parseFromString(text, "application/xml");
	const root = doc.documentElement;
	const periods = doc.getElementsByTagNameNS("*", "Period");

	if (
		root.localName !== "MPD" ||
		periods.length !== 1 ||
		root.getAttribute("type") === "dynamic" ||
		doc.getElementsByTagNameNS("*", "ContentProtection").length
	) {
		throw Error("保護された配信または未対応のDASH形式です");
	}

	const period = periods[0];
	const seconds = elapsed(
		period.getAttribute("duration") ??
			root.getAttribute("mediaPresentationDuration") ??
			"",
	);
	const tracks = [...period.getElementsByTagNameNS("*", "Representation")].map(
		(rep) => {
			const group = rep.parentElement;
			const type =
				rep.getAttribute("mimeType") ??
				group?.getAttribute("mimeType") ??
				group?.getAttribute("contentType") ??
				"";

			return { rep, group, type };
		},
	);

	const audio = tracks.find((track) => track.type.startsWith("audio"));
	const videos = tracks.filter((track) => track.type.startsWith("video"));
	const sound = audio?.group
		? segments([root, period, audio.group, audio.rep], { url, seconds })
		: undefined;

	if (!videos.length && sound) {
		return [{ title: "音声", files: manifest(url, { audio: sound }) }];
	}

	return videos.flatMap(({ rep, group }) => {
		if (!group) {
			return [];
		}

		const video = segments([root, period, group, rep], { url, seconds });
		const height = rep.getAttribute("height");

		return [
			{
				title: height ? `${height}p` : "オリジナル",
				files: manifest(url, { audio: sound, video }),
			},
		];
	});
}
