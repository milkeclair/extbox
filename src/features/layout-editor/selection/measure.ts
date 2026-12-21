import { boxBounds } from "../layout/bounds";
import type { Box } from "../layout/geometry";

interface Track {
	items: HTMLElement[];
	box: Box;
}

export function measureTrack(items: HTMLElement[]): Track {
	return {
		items,
		box: boxBounds(items.map((item) => item.getBoundingClientRect())),
	};
}
