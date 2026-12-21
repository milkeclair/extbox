import type { Layout } from "../../canvas";
import type { Measurement } from "../../selection/target";
import type { Box } from "../../snapshot";
import type { Tracks } from "../collect";
import { plan, type Region } from "../plan";
import { region } from "../region";
import { move } from "./move";
import { position } from "./position";
import { trackDrop } from "./track";

const labels = {
	left: "左に挿入",
	right: "右に挿入",
	top: "上に挿入",
	bottom: "下に挿入",
	center: "入れ替え",
};

interface DropTarget {
	node: HTMLElement;
	group: HTMLElement[];
	zone: Box;
	tracks?: Tracks;
	measurement: Measurement;
}
interface DropOptions {
	target: DropTarget;
	items: HTMLElement[];
	initial: Layout;
	point: { x: number; y: number };
}

interface BlockTarget {
	node: HTMLElement;
	items: HTMLElement[];
	x: number;
	y: number;
}

function blockDrop(ctx: Region, options: BlockTarget) {
	const { items, node, x, y } = options;
	const side = position(ctx.boxOf(node), { x, y });
	const next = move(ctx.tree.tile, {
		source: ctx.nodes.indexOf(items[0]),
		selected: items.map((item) => ctx.nodes.indexOf(item)),
		target: ctx.nodes.indexOf(node),
		position: side,
		heights: (index) => ctx.boxOf(ctx.nodes[index]).height,
	});
	const preview =
		next === undefined ? undefined : plan({ ...ctx, items }, next);

	if (preview) {
		return {
			...preview,
			zone: ctx.boxOf(node),
			label: labels[side],
		};
	}
}

export function findDrop({
	target,
	items,
	initial,
	point: { x, y },
}: DropOptions) {
	const { node, group, zone, tracks } = target;
	const ctx = region(initial, {
		items: [...items, ...group],
		measurement: target.measurement,
	});

	if (!ctx) {
		return;
	}

	if (tracks) {
		const change = trackDrop({ ...ctx, items }, { tracks, node, x, y });

		if (!change) {
			return;
		}

		const preview = plan({ ...ctx, items }, change.tile);

		return preview && { ...preview, zone, label: labels[change.side] };
	}

	return blockDrop(ctx, { node, items, x, y });
}
