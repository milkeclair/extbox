import { mediaUrl } from "../detect/url";
import { checkPlaylist } from "./check";
import { originalFirst } from "./quality/audio";
import { renditions } from "./quality/renditions";

function attributes(line: string) {
	const values = new Map<string, string>();

	for (const [, key, value] of line.matchAll(/([A-Z0-9-]+)=("[^"]*"|[^,]*)/g)) {
		values.set(key, value.replace(/^"|"$/g, ""));
	}

	return values;
}

function audio(lines: string[], group: string) {
	return lines
		.flatMap((line) => {
			if (!line.startsWith("#EXT-X-MEDIA:")) {
				return [];
			}

			const tags = attributes(line);

			if (tags.get("TYPE") !== "AUDIO" || tags.get("GROUP-ID") !== group) {
				return [];
			}

			const label = tags.get("NAME") || tags.get("LANGUAGE") || "音声";
			const isOriginal =
				tags
					.get("CHARACTERISTICS")
					?.split(",")
					.includes("public.original-content") ?? false;

			return [
				{ line, label, isOriginal, isDefault: tags.get("DEFAULT") === "YES" },
			];
		})
		.sort(originalFirst);
}

function direct(source: string, text: string) {
	if (!text.includes("#EXTINF:")) {
		throw new DOMException(
			"再生リストに保存できる映像や音声がありません",
			"MediaError",
		);
	}

	const files = new Map<string, string>();

	if (text.includes("#EXT-X-ENDLIST")) {
		files.set(source, text);
	}

	return [{ title: "オリジナル", files }];
}

export function playlist(source: string, text: string) {
	if (!text.trimStart().startsWith("#EXTM3U")) {
		throw Error("再生リストを読み取れません");
	}

	checkPlaylist(text);
	const lines = text.trim().split(/\r?\n/);
	const videos = renditions(lines);
	const [video] = videos;

	if (!video) {
		return direct(source, text);
	}

	const group = attributes(video.line).get("AUDIO");
	const tracks = group ? audio(lines, group) : [];
	const shared = lines.filter(
		(line) =>
			line.startsWith("#") &&
			!line.startsWith("#EXT-X-STREAM-INF:") &&
			!line.startsWith("#EXT-X-MEDIA:"),
	);
	const path = mediaUrl(video.path, source).href;

	if (group && !tracks.length) {
		throw new DOMException("配信の音声グループが見つかりません", "MediaError");
	}

	const options = tracks.length ? tracks : [{ label: "オリジナル", line: "" }];

	return options.map((track) => {
		const single = [...shared, track.line, video.line, path]
			.filter(Boolean)
			.join("\n");

		const master = { videos, audio: attributes(track.line).get("URI") };

		return { title: track.label, files: new Map([[source, single]]), master };
	});
}
