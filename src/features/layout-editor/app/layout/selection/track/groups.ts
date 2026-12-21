import type { Mode } from "../../../editor/ui/mode";
import { visible } from "../element/visible";
import { groupCells } from "./groupCells";

export function trackGroups(parent: HTMLElement, axis: Mode) {
	return groupCells(visible(parent), {
		axis,
		read: (item) => item.getBoundingClientRect(),
	});
}
