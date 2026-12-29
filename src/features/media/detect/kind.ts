const suffixes = {
	image: /\.(?:jpe?g|png|avif|svg|gif|webp|bmp|ico|jxl)$/i,
	video: /\.(?:mp4|webm|mov|m4v|mkv|avi|ogv|mpeg)$/i,
	audio: /\.(?:m4a|mp3|aac|wav|flac|oga|ogg|opus|weba)$/i,
	subtitle: /\.(?:vtt|srt|ttml)$/i,
	hls: /\.m3u8$/i,
	dash: /\.mpd$/i,
};

export type Kind = keyof typeof suffixes;

export function kind(url: string, mime = ""): Kind | undefined {
	const type = mime.split(";")[0].toLowerCase().trim();

	if (type.includes("mpegurl")) {
		return "hls";
	}

	if (type === "application/dash+xml") {
		return "dash";
	}

	const path = new URL(url).pathname;

	if (/\.(?:m4s|ts|cmfv|cmfa)$/i.test(path)) {
		return;
	}

	for (const name of [
		"image",
		"video",
		"audio",
		"subtitle",
		"hls",
		"dash",
	] as const) {
		if (suffixes[name].test(path)) {
			return name;
		}
	}

	if (type === "text/vtt" || type === "application/x-subrip") {
		return "subtitle";
	}

	return (["video", "audio", "image"] as const).find((name) =>
		type.startsWith(`${name}/`),
	);
}
