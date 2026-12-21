import { trackGroups } from "../../selection/track/groups";
import type { Mode } from "../../selection/track/mode";
import type { Layout } from "../canvas";
import { collect } from "../flow/collect";
import { expand } from "../flow/expand";
import { region } from "../flow/region";
import { resize } from "./resize";

interface Divider {
	items: HTMLElement[];
	axis: Mode;
	layout: Layout;
	edge: string;
}

function adjacentArea({ items, axis, layout }: Divider, side: string) {
	const current = region(layout, [items[0]]);

	if (current) {
		return current;
	}

	const parent = items[0].parentElement;

	if (!parent) {
		return;
	}

	const lines = trackGroups(parent, axis);
	const index = lines.findIndex((line) => line.items.includes(items[0]));
	const adjacent = lines[index + ("wn".includes(side) ? -1 : 1)];

	if (adjacent && items.every((item) => lines[index]?.items.includes(item))) {
		return region(layout, [...items, ...adjacent.items]);
	}
}

export function trackDivider(options: Divider) {
	const { items, axis, edge } = options;
	const side = [...edge].find((key) =>
		(axis === "column" ? "we" : "ns").includes(key),
	);

	if (!side) {
		return;
	}

	const area = adjacentArea(options, side);

	if (!area) {
		return;
	}

	const ctx = { ...area, items };
	const result = collect(ctx, axis);

	if (!result) {
		return;
	}

	const { root, selected, lines: branches } = result;

	return (delta: { dx: number; dy: number }) => {
		const tree = resize(root.tile, {
			index: selected[0],
			area: ctx.box,
			edge: side,
			delta,
		});

		return tree === root.tile
			? undefined
			: { ctx, tile: expand(tree, branches) };
	};
}
