import type { Layout } from "../layout/canvas";
import { arrange, type Tile } from "../layout/flow/arrange";
import { move } from "../layout/flow/move";
import { region } from "../layout/flow/region";
import { resize } from "../layout/flow/resize";
import { geometry } from "../layout/geometry";
import { detect } from "../selection/detect";
import { tracks } from "../selection/tracks";
import { position } from "./position";
import { trackDrop } from "./trackDrop";

const labels = {
	left: "左に挿入",
	right: "右に挿入",
	top: "上に挿入",
	bottom: "下に挿入",
	center: "入れ替え",
};
const { minimum } = arrange;

interface DropOptions {
	host: HTMLElement;
	items: HTMLElement[];
	initial: Layout;
}

type Region = NonNullable<ReturnType<typeof region>>;

function plan(ctx: Region, tile: Tile) {
	const { nodes, layout, box, items } = ctx;
	const positions = new Map(arrange.rectangles(tile, box));
	const boxes = items.flatMap(
		(item) => positions.get(nodes.indexOf(item)) ?? [],
	);
	const target = geometry.bounds(boxes);

	if (
		boxes.length !== items.length ||
		[...positions.values()].some(
			(area) => area.width < minimum || area.height < minimum,
		)
	) {
		return;
	}

	const result = new Map(layout);
	const owner = nodes[Math.min(...positions.keys())];

	for (const index of positions.keys()) {
		const node = nodes[index];
		const { locked, hidden, group, scroll } = layout.get(node) ?? {};

		if (locked) {
			return;
		}

		result.set(node, {
			group,
			hidden,
			scroll: scroll ?? true,
			flow: node === owner ? tile : undefined,
		});
	}

	return { target, result };
}

function members(layout: Layout) {
	const nodes = [...layout.keys()];
	const tiles = [...layout.values()].flatMap(({ flow }) =>
		flow === undefined ? [] : arrange.leaves(flow),
	);

	return tiles.map((index) => nodes[index]);
}

function drop({ host, items, initial }: DropOptions) {
	const managed = members(initial);

	return ({ clientX: x, clientY: y }: PointerEvent) => {
		const axis = tracks.mode(host);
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

		const group = tracks.members(host, node);
		const zone = tracks.measure(group).box;
		const ctx = region(initial, [...items, ...group]);

		if (!ctx) {
			return;
		}

		if (axis) {
			const change = trackDrop.drop({ ...ctx, items }, { axis, node, x, y });

			if (!change) {
				return;
			}

			const preview = plan({ ...ctx, items }, change.tile);

			return preview && { ...preview, zone, label: labels[change.side] };
		}

		return blockDrop(ctx, { node, items, x, y });
	};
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

interface ResizeOptions {
	host: HTMLElement;
	items: HTMLElement[];
	layout: Layout;
	edge: string;
}

function divider({ host, items, layout, edge }: ResizeOptions) {
	const axis = tracks.mode(host);
	const [item] = items;

	if (axis) {
		const adjust = trackDrop.divider({ items, axis, layout, edge });

		if (adjust) {
			return (delta: { dx: number; dy: number }) => {
				const change = adjust(delta);

				return change && (plan(change.ctx, change.tile) ?? { result: layout });
			};
		}
	}

	const ctx = members(layout).includes(item)
		? region(layout, [item])
		: undefined;

	if (!ctx) {
		return;
	}

	return (delta: { dx: number; dy: number }) => {
		const tile = resize(ctx.tile, {
			index: ctx.nodes.indexOf(item),
			area: ctx.box,
			edge,
			delta,
		});

		return tile === ctx.tile
			? undefined
			: (plan({ ...ctx, items }, tile) ?? { result: layout });
	};
}

export const destination = { drop, divider, members };
