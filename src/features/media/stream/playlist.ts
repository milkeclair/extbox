import { mediaUrl } from "../detect/url";
import { checkPlaylist } from "./check";
import { renditions } from "./quality/renditions";

interface Variant {
	title: string;
	files: Map<string, string>;
}

function title({
	width,
	height,
	rate,
}: {
	width: number;
	height: number;
	rate: number;
}) {
	const kilo = 1000;
	const size = width && height ? `${width}x${height}` : undefined;

	return (
		[size, rate && `${Math.round(rate / kilo)} kbps`]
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
	const variants = renditions(lines).map(({ line, path, quality }) => {
		const single = [...shared, line, mediaUrl(path, source).href].join("\n");

		return { title: title(quality), files: new Map([[source, single]]) };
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
