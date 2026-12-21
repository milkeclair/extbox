import type { Box } from "@web/geometry/snapshot";
import type { Scope } from "../../../editor/ui/mode";
import { groupCells } from "./groupCells";

export function tracksFor(host: Scope) {
	const axis = host.mode;

	if (!axis) {
		return;
	}

	return {
		axis,
		group: (cells: HTMLElement[], read: (node: HTMLElement) => Box) =>
			groupCells(cells, { axis, read }),
	};
}
