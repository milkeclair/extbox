import { trackMode } from "../../../editor/ui/mode";
import { groupCells } from "./groupCells";

export function tracksFor(host: HTMLElement) {
	const axis = trackMode(host);

	if (!axis) {
		return;
	}

	return { axis, group: (cells: HTMLElement[]) => groupCells(cells, axis) };
}
