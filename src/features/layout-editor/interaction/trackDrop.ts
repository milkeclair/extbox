import type { Layout } from "../layout/canvas";
import { arrange, type Tile } from "../layout/flow/arrange";
import { type Branch, compose } from "../layout/flow/compose";
import { move, type Position } from "../layout/flow/move";
import { region } from "../layout/flow/region";
import { resize } from "../layout/flow/resize";
import { tracks } from "../selection/tracks";
import { position } from "./position";

type Region = NonNullable<ReturnType<typeof region>>;

interface Target {
	axis: "row" | "column";
	node: HTMLElement;
	x: number;
	y: number;
}

// 共通の領域にあるセルを一度行・列にまとめ、入れ替え後にセルの番号へ戻す。
function group(items: HTMLElement[], nodes: HTMLElement[]) {
	const cells = items.map((item) => ({
		tile: nodes.indexOf(item),
		box: item.getBoundingClientRect(),
	}));

	return cells.length === 1 ? cells[0] : compose(cells);
}

function expand(tile: Tile, lines: Branch[]): Tile {
	if (typeof tile === "number") {
		return lines[tile].tile;
	}

	return {
		...tile,
		parts: tile.parts.map((part) => ({
			...part,
			tile: expand(part.tile, lines),
		})),
	};
}

function direction({ axis, x, y }: Target, box: Branch["box"]): Position {
	const side = position(box, { x, y });
	const valid = axis === "column" ? ["left", "right"] : ["top", "bottom"];

	return valid.includes(side) ? side : "center";
}

function collect(ctx: Region, axis: Target["axis"]) {
	const cells = arrange.leaves(ctx.tile).map((index) => ctx.nodes[index]);
	const groups = tracks.groupCells(cells, axis);

	if (groups.length < 2) {
		return;
	}

	const lines: Branch[] = [];

	for (const line of groups) {
		const branch = group(line.items, ctx.nodes);

		if (!branch) {
			return;
		}

		lines.push(branch);
	}

	const root = compose(lines.map(({ box }, tile) => ({ tile, box })));
	const selected = groups.flatMap((line, index) =>
		line.items.some((item) => ctx.items.includes(item)) ? [index] : [],
	);

	if (root && selected.length) {
		return { groups, lines, root, selected };
	}
}

function drop(ctx: Region, target: Target) {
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

interface Divider {
	items: HTMLElement[];
	axis: Target["axis"];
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

	const lines = tracks.groups(parent, axis);
	const index = lines.findIndex((line) => line.items.includes(items[0]));
	const adjacent = lines[index + ("wn".includes(side) ? -1 : 1)];

	if (adjacent && items.every((item) => lines[index]?.items.includes(item))) {
		return region(layout, [...items, ...adjacent.items]);
	}
}

function divider(options: Divider) {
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

export const trackDrop = { drop, divider };
