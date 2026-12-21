import type { Box } from "../../geometry/snapshot";
import type { Layout } from "../canvas";
import type { Tracks } from "../flow/collect";
import { region } from "../flow/region";
import { plan, type Region } from "../plan";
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

interface DropOptions {
	pick: (point: {
		x: number;
		y: number;
	}) =>
		| { node: HTMLElement; group: HTMLElement[]; zone: Box; tracks?: Tracks }
		| undefined;
	items: HTMLElement[];
	initial: Layout;
}

interface BlockTarget {
	node: HTMLElement;
	items: HTMLElement[];
	x: number;
	y: number;
}

function blockDrop(ctx: Region, options: BlockTarget) {
	const { items, node, x, y } = options;
	const side = position(node.getBoundingClientRect(), { x, y });
	const next = move(ctx.tile, {
		source: ctx.nodes.indexOf(items[0]),
		selected: items.map((item) => ctx.nodes.indexOf(item)),
		target: ctx.nodes.indexOf(node),
		position: side,
		heights: (index) => ctx.nodes[index].getBoundingClientRect().height,
	});
	const preview =
		next === undefined ? undefined : plan({ ...ctx, items }, next);

	if (preview) {
		return {
			...preview,
			zone: node.getBoundingClientRect(),
			label: labels[side],
		};
	}
}

export function findDrop({ pick, items, initial }: DropOptions) {
	return ({ clientX: x, clientY: y }: PointerEvent) => {
		const target = pick({ x, y });

		if (!target) {
			return;
		}

		const { node, group, zone, tracks } = target;
		const ctx = region(initial, [...items, ...group]);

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
	};
}
