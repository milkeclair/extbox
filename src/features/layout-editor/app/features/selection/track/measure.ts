import { boxBounds } from "../../geometry/bounds";
import type { Box } from "../../geometry/snapshot";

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
