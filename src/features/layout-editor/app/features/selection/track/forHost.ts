import { groupCells } from "./groupCells";
import { trackMode } from "./mode";

export function tracksFor(host: HTMLElement) {
	const axis = trackMode(host);

	if (!axis) {
		return;
	}

	return { axis, group: (cells: HTMLElement[]) => groupCells(cells, axis) };
}
