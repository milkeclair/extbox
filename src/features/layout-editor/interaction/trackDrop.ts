import type { Branch } from "../layout/flow/compose";
import { move, type Position } from "../layout/flow/move";
import { collect } from "./collect";
import { expand } from "./expand";
import type { Region } from "./plan";
import { position } from "./position";

interface Target {
	axis: "row" | "column";
	node: HTMLElement;
	x: number;
	y: number;
}

function direction({ axis, x, y }: Target, box: Branch["box"]): Position {
	const side = position(box, { x, y });
	const valid = axis === "column" ? ["left", "right"] : ["top", "bottom"];

	return valid.includes(side) ? side : "center";
}

export function trackDrop(ctx: Region, target: Target) {
	const result = collect(ctx, target.axis);

	if (!result) {
		return;
	}

	const { groups, lines, root, selected } = result;
	const source = selected[0];
	const index = groups.findIndex((line) => line.items.includes(target.node));

	if (index < 0 || selected.includes(index)) {
		return;
	}

	const side = direction(target, lines[index].box);
	const next = move(root.tile, {
		source,
		selected,
		target: index,
		position: side,
	});

	if (next !== undefined) {
		return { tile: expand(next, lines), side };
	}
}
