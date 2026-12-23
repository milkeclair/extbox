import { boxBounds } from "@web/geometry/bounds";
import { tileLeaves } from "../flow/arrange";
import { type Branch, compose } from "../flow/compose";
import type { Layout, Patch } from "../render/canvas";
import type { Measurement } from "../selection/target";

interface Context {
	measurement: Measurement;
	layout: Map<HTMLElement, Patch>;
	nodes: HTMLElement[];
	items: HTMLElement[];
}

function collect(node: HTMLElement, ctx: Context): Branch | undefined {
	const { items, nodes, layout } = ctx;

	if (layout.get(node)?.locked) {
		return;
	}

	if (
		!items.includes(node) &&
		items.some((item) => ctx.measurement.contains(node, item))
	) {
		const children = ctx.measurement.branches.get(node) ?? [];
		const branches = children
			.map((child) => collect(child, ctx))
			.filter((child) => child !== undefined);

		if (children.length !== branches.length || !branches.length) {
			return;
		}

		if (branches.length === 1) {
			return branches[0];
		}

		return compose(branches);
	}

	if (!layout.has(node)) {
		layout.set(node, {});
		nodes.push(node);
	}

	return {
		tile: nodes.indexOf(node),
		box: ctx.measurement.box(node),
	};
}

function existing(ctx: Context) {
	const { layout, nodes, items } = ctx;

	for (const patch of layout.values()) {
		if (patch.flow === undefined) {
			continue;
		}

		const members = tileLeaves(patch.flow).map((index) => nodes[index]);

		if (items.every((item) => members.includes(item))) {
			const box = boxBounds(members.map(ctx.measurement.box));

			return { tile: patch.flow, box };
		}
	}
}

export function region(
	layout: Layout,
	{ items, measurement }: { items: HTMLElement[]; measurement: Measurement },
) {
	const nodes = [...layout.keys()];
	const ctx = { nodes, items, measurement, layout: new Map(layout) };
	const base = { nodes, items, layout: ctx.layout, boxOf: measurement.box };
	const saved = existing(ctx);

	if (saved) {
		return { ...base, tree: saved };
	}

	const parent = measurement.root;

	if (!parent || items.includes(parent)) {
		return;
	}

	const range = span(ctx, parent);
	const branches = range
		.map((child) => collect(child, ctx))
		.filter((child) => child !== undefined);

	if (range.length !== branches.length || branches.length < 2) {
		return;
	}

	const root = compose(branches);

	if (!root) {
		return;
	}

	const members = tileLeaves(root.tile);

	if (
		!items.every((item) => members.includes(nodes.indexOf(item))) ||
		!replaceable(ctx, members)
	) {
		return;
	}

	return { ...base, tree: root };
}

function span(
	{ measurement, items }: Pick<Context, "items" | "measurement">,
	parent: HTMLElement,
) {
	const children = measurement.branches.get(parent) ?? [];
	const selected = children.filter((child) =>
		items.some((item) => measurement.contains(child, item)),
	);

	if (!selected.length) {
		return [];
	}

	const area = boxBounds(selected.map(measurement.box));

	return children.filter((child) => {
		const box = measurement.box(child);

		return (
			box.x + box.width > area.x &&
			box.x < area.x + area.width &&
			box.y + box.height > area.y &&
			box.y < area.y + area.height
		);
	});
}

// 既に並べ替えた列の中を編集するときは、列の配置を子の配置へ引き継ぐ。
// プリセット内の番号を変えないよう、元の列は Map に残す。

function replaceable(
	{
		nodes,
		layout,
		measurement,
	}: Omit<Context, "measurement"> & {
		measurement: Pick<Measurement, "contains">;
	},
	members: number[],
) {
	const selected = members.map((index) => nodes[index]);

	for (const { flow } of layout.values()) {
		if (flow === undefined) {
			continue;
		}

		const previous = tileLeaves(flow).map((index) => nodes[index]);
		const touches = previous.some((old) =>
			selected.some(
				(node) =>
					measurement.contains(node, old) || measurement.contains(old, node),
			),
		);

		if (!touches) {
			continue;
		}

		if (
			!previous.every((old) =>
				selected.some((node) => measurement.contains(old, node)),
			)
		) {
			return false;
		}

		for (const old of previous) {
			if (!selected.includes(old)) {
				const patch = layout.get(old);
				layout.set(old, { ...patch, flow: undefined, scroll: undefined });
			}
		}
	}

	return true;
}
