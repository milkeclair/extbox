import type { PlaybackLists } from "@contracts/media";

export function playbackLists({ url, manifest }: PlaybackLists) {
	return new Map([[url, manifest]]);
}
