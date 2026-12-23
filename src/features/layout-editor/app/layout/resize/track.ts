import { expand } from "../flow/expand";
import { collect, type Tracks } from "../regions/collect";
import { region } from "../regions/region";
import type { Layout } from "../render/canvas";
import type { Measurement } from "../selection/target";
import { resize } from "./resize";

interface Divider {
	measurement: Measurement;
	items: HTMLElement[];
	tracks: Tracks;
	layout: Layout;
	edge: string;
}

function adjacentArea(
	{ measurement, items, tracks, layout }: Divider,
	side: string,
) {
	const current = region(layout, { items: [items[0]], measurement });

	if (current) {
		return current;
	}

	const lines = tracks.group(measurement.adjacent.lines, measurement.box);
	const index = lines.findIndex((line) => line.items.includes(items[0]));
	const adjacent = lines[index + ("wn".includes(side) ? -1 : 1)];

	if (adjacent && items.every((item) => lines[index]?.items.includes(item))) {
		return region(layout, {
			items: [...items, ...adjacent.items],
			measurement,
		});
	}
}

export function trackDivider(options: Divider) {
	const { items, tracks, edge } = options;
	const side = [...edge].find((key) =>
		(tracks.axis === "column" ? "we" : "ns").includes(key),
	);

	if (!side) {
		return;
	}

	const area = adjacentArea(options, side);

	if (!area) {
		return;
	}

	const ctx = { ...area, items };
	const result = collect(ctx, tracks);

	if (!result) {
		return;
	}

	const { root, selected, lines: branches } = result;

	return (delta: { dx: number; dy: number }) => {
		const tree = resize(root.tile, {
			index: selected[0],
			area: ctx.tree.box,
			edge: side,
			delta,
		});

		return tree === root.tile
			? undefined
			: { ctx, tile: expand(tree, branches) };
	};
}
