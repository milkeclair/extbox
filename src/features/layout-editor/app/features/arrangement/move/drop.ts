import { detect } from "../../selection/detect";
import { measureTrack } from "../../selection/track/measure";
import { trackMembers } from "../../selection/track/members";
import { trackMode } from "../../selection/track/mode";
import type { Layout } from "../canvas";
import { region } from "../flow/region";
import { flowMembers } from "../members";
import type { Region } from "../plan";
import { plan } from "../plan";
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
	host: HTMLElement;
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

export function findDrop({ host, items, initial }: DropOptions) {
	const managed = flowMembers(initial);

	return ({ clientX: x, clientY: y }: PointerEvent) => {
		const axis = trackMode(host);
		const hit = detect({ x, y, host, ignore: items });
		const node = axis
			? hit.path[hit.index]
			: (hit.path
					.slice(0, hit.index + 1)
					.find((item) => managed.includes(item)) ??
				hit.path.find(
					(item) => item.parentElement === items[0].parentElement,
				) ??
				hit.path[hit.index]);

		if (!node) {
			return;
		}

		const group = trackMembers(host, node);
		const zone = measureTrack(group).box;
		const ctx = region(initial, [...items, ...group]);

		if (!ctx) {
			return;
		}

		if (axis) {
			const change = trackDrop({ ...ctx, items }, { axis, node, x, y });

			if (!change) {
				return;
			}

			const preview = plan({ ...ctx, items }, change.tile);

			return preview && { ...preview, zone, label: labels[change.side] };
		}

		return blockDrop(ctx, { node, items, x, y });
	};
}
