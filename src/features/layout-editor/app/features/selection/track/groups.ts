import { visible } from "../../arrangement/flow/visible";
import { groupCells } from "./groupCells";
import type { Mode } from "./mode";

export function trackGroups(parent: HTMLElement, axis: Mode) {
	return groupCells(visible(parent), axis);
}
