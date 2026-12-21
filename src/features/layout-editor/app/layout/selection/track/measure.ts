import { boxBounds } from "../../bounds";
import type { Box } from "../../snapshot";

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
