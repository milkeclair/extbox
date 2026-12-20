import type { Layout } from "../canvas";
import { geometry } from "../geometry";
import { arrange } from "./arrange";
import { type Branch, compose } from "./compose";

function visible(parent: HTMLElement) {
	return [...parent.children].filter((child): child is HTMLElement => {
		if (!(child instanceof HTMLElement)) {
			return false;
		}

		const box = child.getBoundingClientRect();

		return (
			box.width > 1 &&
			box.height > 1 &&
			!/absolute|fixed/.test(getComputedStyle(child).position)
		);
	});
}

interface Context {
	layout: Layout;
	nodes: HTMLElement[];
	items: HTMLElement[];
}

function collect(node: HTMLElement, ctx: Context): Branch | undefined {
	const { items, nodes, layout } = ctx;

	if (layout.get(node)?.locked) {
		return;
	}

	if (!items.includes(node) && items.some((item) => node.contains(item))) {
		const children = visible(node);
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
		box: geometry.snapshot(node.getBoundingClientRect()),
	};
}

function existing(ctx: Context) {
	const { layout, nodes, items } = ctx;

	for (const patch of layout.values()) {
		if (patch.flow === undefined) {
			continue;
		}

		const members = arrange.leaves(patch.flow).map((index) => nodes[index]);

		if (items.every((item) => members.includes(item))) {
			const box = geometry.bounds(
				members.map((item) => item.getBoundingClientRect()),
			);

			return { tile: patch.flow, box };
		}
	}
}

export function region(layout: Layout, items: HTMLElement[]) {
	const nodes = [...layout.keys()];
	const ctx = { nodes, items, layout: new Map(layout) };
	const saved = existing(ctx);

	if (saved) {
		return { ...ctx, ...saved };
	}

	const parent = [...ancestors(items[0])].find((candidate) =>
		items.every((node) => candidate.contains(node)),
	);

	if (!parent || items.includes(parent)) {
		return;
	}

	const range = span(parent, items);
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

	const members = arrange.leaves(root.tile);

	if (
		!items.every((item) => members.includes(nodes.indexOf(item))) ||
		conflict(ctx, members)
	) {
		return;
	}

	return { ...ctx, ...root };
}

function* ancestors(item: HTMLElement): Generator<HTMLElement> {
	if (item.parentElement) {
		yield item.parentElement;
		yield* ancestors(item.parentElement);
	}
}

function span(parent: HTMLElement, items: HTMLElement[]) {
	const children = visible(parent);
	const selected = children.filter((child) =>
		items.some((item) => child.contains(item)),
	);

	const box = geometry.bounds(
		selected.map((child) => child.getBoundingClientRect()),
	);

	return children.filter((child) => {
		const rect = child.getBoundingClientRect();

		return (
			rect.right > box.x &&
			rect.left < box.x + box.width &&
			rect.bottom > box.y &&
			rect.top < box.y + box.height
		);
	});
}

function conflict({ nodes, layout }: Context, members: number[]) {
	const selected = members.map((index) => nodes[index]);

	const intersects = (index: number) =>
		selected.some(
			(node) => node.contains(nodes[index]) || nodes[index].contains(node),
		);

	return [...layout.values()].some(({ flow }) => {
		if (flow === undefined) {
			return false;
		}

		const others = arrange.leaves(flow);

		return (
			!others.every((index) => members.includes(index)) &&
			others.some(intersects)
		);
	});
}
