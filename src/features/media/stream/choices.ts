import { variants } from "./dash/variants";
import { playlist } from "./playlist";
import type { renditions } from "./quality/renditions";

export interface Track {
	title: string;
	files: Map<string, string>;
	master?: { videos: ReturnType<typeof renditions>; audio?: string };
}

export function choices(url: string, text: string): Track[] {
	const tracks = text.trimStart().startsWith("#EXTM3U")
		? playlist(url, text)
		: variants(url, text);

	if (!tracks.length) {
		throw new DOMException("保存できるトラックがありません", "MediaError");
	}

	return tracks;
}
