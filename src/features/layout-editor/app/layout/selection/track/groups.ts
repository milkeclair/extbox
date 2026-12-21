import { visible } from "@web/dom/traversal/visible";
import type { Mode } from "../../../editor/ui/mode";
import { groupCells } from "./groupCells";

export function trackGroups(parent: HTMLElement, axis: Mode) {
	return groupCells(visible(parent), {
		axis,
		read: (item) => item.getBoundingClientRect(),
	});
}
