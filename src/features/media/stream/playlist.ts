import { mediaUrl } from "../detect/url";
import { checkPlaylist } from "./check";

interface Variant {
	title: string;
	files: Map<string, string>;
}

function title(info: string) {
	const size = info.match(/RESOLUTION=([0-9]+x[0-9]+)/)?.[1];
	const rate = info.match(/BANDWIDTH=(\d+)/)?.[1];
	const kilo = 1000;

	return (
		[size, rate && `${Math.round(Number(rate) / kilo)} kbps`]
			.filter(Boolean)
			.join(" ") || "自動"
	);
}

export function playlist(source: string, text: string): Variant[] {
	if (!text.trimStart().startsWith("#EXTM3U")) {
		throw Error("再生リストを読み取れません");
	}

	checkPlaylist(text);
	const lines = text.trim().split(/\r?\n/);
	const shared = lines.filter(
		(line) => line.startsWith("#") && !line.startsWith("#EXT-X-STREAM-INF:"),
	);
	const variants = lines.flatMap((line, index) => {
		if (!line.startsWith("#EXT-X-STREAM-INF:")) {
			return [];
		}

		const path = lines[index + 1]?.trim();

		if (!path || path.startsWith("#")) {
			throw Error("画質情報が不正です");
		}

		const single = [...shared, line, mediaUrl(path, source).href].join("\n");

		return [{ title: title(line), files: new Map([[source, single]]) }];
	});

	if (variants.length) {
		return variants;
	}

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
