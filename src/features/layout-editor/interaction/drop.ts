import type { Layout } from "../layout/canvas";
import { arrange, type Tile } from "../layout/flow/arrange";
import { move } from "../layout/flow/move";
import { region } from "../layout/flow/region";
import { resize } from "../layout/flow/resize";
import { detect } from "../selection/detect";
import { position } from "./position";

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
	const target = positions.get(nodes.indexOf(items[0]));

	if (
		!target ||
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
		const columns = host.hasAttribute("data-columns");
		const hit = detect({ x, y, host, ignore: items, columns });
		const node = columns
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

		const ctx = region(initial, [...items, node]);

		if (!ctx) {
			return;
		}

		const side = position(node.getBoundingClientRect(), { x, y });
		const next = move(ctx.tile, {
			source: ctx.nodes.indexOf(items[0]),
			selected: items.map((item) => ctx.nodes.indexOf(item)),
			target: ctx.nodes.indexOf(node),
			position: side,
			heights: (index) => ctx.nodes[index].getBoundingClientRect().height,
		});
		const preview = next === undefined ? undefined : plan(ctx, next);

		if (preview) {
			return { ...preview, label: labels[side] };
		}
	};
}

interface ResizeOptions {
	item: HTMLElement;
	layout: Layout;
	edge: string;
}

function divider({ item, layout, edge }: ResizeOptions) {
	if (!members(layout).includes(item)) {
		return;
	}

	return (delta: { dx: number; dy: number }) => {
		const ctx = region(layout, [item]);

		if (!ctx) {
			return;
		}

		const tile = resize(ctx.tile, {
			index: ctx.nodes.indexOf(item),
			area: ctx.box,
			edge,
			delta,
		});

		return plan(ctx, tile);
	};
}

export const destination = { drop, divider, members };
