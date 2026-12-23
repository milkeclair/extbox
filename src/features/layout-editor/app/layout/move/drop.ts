import type { Tracks } from "../regions/collect";
import { plan, type Region } from "../regions/plan";
import { region } from "../regions/region";
import type { Layout } from "../render/canvas";
import type { DropTarget } from "../selection/target";
import { inset } from "./inset";
import { move, type Position } from "./move";
import { position } from "./position";
import { trackDrop } from "./track";

const labels = {
	left: "左に挿入",
	right: "右に挿入",
	top: "上に挿入",
	bottom: "下に挿入",
	center: "入れ替え",
};

interface DropOptions {
	target: DropTarget;
	items: HTMLElement[];
	initial: Layout;
}

function blockDrop(ctx: Region, node: HTMLElement) {
	const { items, nodes } = ctx;
	function place(side: Position) {
		return move(ctx.tree.tile, {
			source: nodes.indexOf(items[0]),
			selected: items.map((item) => nodes.indexOf(item)),
			target: nodes.indexOf(node),
			position: side,
			measure: (index) => ctx.boxOf(nodes[index]),
		});
	}

	return { box: ctx.boxOf(node), place };
}

function directions(axis?: Tracks["axis"]): Position[] {
	if (axis === "column") {
		return ["center", "left", "right"];
	}

	return axis === "row"
		? ["center", "top", "bottom"]
		: ["center", "left", "right", "top", "bottom"];
}

export function findDrop({ target, items, initial }: DropOptions) {
	const { node, group, tracks } = target;
	const base = region(initial, {
		items: [...items, ...group],
		measurement: target.measurement,
	});

	if (!base) {
		return;
	}

	const ctx = { ...base, items };
	const operation = tracks
		? trackDrop(ctx, { tracks, node })
		: blockDrop(ctx, node);

	if (!operation) {
		return;
	}

	return zones(ctx, { ...operation, axis: tracks?.axis });
}

function zones(
	ctx: Region,
	{
		box,
		place,
		axis,
	}: ReturnType<typeof blockDrop> & { axis?: Tracks["axis"] },
) {
	const sides = directions(axis);
	const plans = new Map<Position, NonNullable<ReturnType<typeof plan>>>();

	for (const side of sides) {
		const tile = place(side);
		const preview = tile === undefined ? undefined : plan(ctx, tile);

		if (preview) {
			plans.set(side, preview);
		}
	}

	if (!plans.size) {
		return;
	}

	const guide = {
		box,
		inset: inset(box),
		axis,
		available: [...plans.keys()],
	};

	function locate(point: { x: number; y: number }) {
		const side = position(box, point);

		return sides.includes(side) ? side : "center";
	}

	function resolve(point: { x: number; y: number }) {
		const side = locate(point);
		const result = plans.get(side);

		if (result) {
			return {
				preview: {
					...result,
					label: labels[side],
					guide: { ...guide, active: side },
				},
				contains: ({ x, y }: { x: number; y: number }) =>
					x >= box.x &&
					y >= box.y &&
					x < box.x + box.width &&
					y < box.y + box.height &&
					locate({ x, y }) === side,
			};
		}
	}

	return { guide, resolve };
}
export type Guide = NonNullable<ReturnType<typeof findDrop>>["guide"] & {
	active?: Position;
};
