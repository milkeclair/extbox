import { variants } from "./dash/variants";
import { playlist } from "./playlist";

export function choices(url: string, text: string) {
	const tracks = text.trimStart().startsWith("#EXTM3U")
		? playlist(url, text)
		: variants(url, text);

	if (!tracks.length) {
		throw new DOMException("保存できるトラックがありません", "MediaError");
	}

	return tracks;
}
