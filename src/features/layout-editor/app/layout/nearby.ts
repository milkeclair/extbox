import type { Scope } from "../editor/ui/mode";
import type { Layout } from "./canvas";
import { flowMembers } from "./compute/members";
import { findDrop, type Guide } from "./compute/move/drop";
import { selectable } from "./selection/element/selectable";
import { dropTarget } from "./selection/target";

interface Options {
	host: Scope;
	items: HTMLElement[];
	initial: Layout;
}

function* visibleBlocks(items: HTMLElement[]) {
	const sampled = new Set<string>();

	for (const node of document.body.querySelectorAll("*")) {
		if (
			!(node instanceof HTMLElement) ||
			items.some((item) => item.contains(node))
		) {
			continue;
		}

		const point = midpoint(node);

		if (!point) {
			continue;
		}

		const key = `${point.x},${point.y}`;

		if (!sampled.has(key)) {
			sampled.add(key);
			yield point;
		}
	}
}

function midpoint(node: HTMLElement) {
	const rect = node.getBoundingClientRect();
	const left = Math.max(0, rect.left);
	const right = Math.min(innerWidth, rect.right);
	const top = Math.max(0, rect.top);
	const bottom = Math.min(innerHeight, rect.bottom);

	if (left < right && top < bottom && selectable(rect)) {
		return { x: (left + right) / 2, y: (top + bottom) / 2 };
	}
}

export function nearby({ host, items, initial }: Options) {
	const { pick } = dropTarget({ host, items, managed: flowMembers(initial) });
	const seen = new Set(items);
	const guides: Guide[] = [];

	for (const point of visibleBlocks(items)) {
		const target = pick(point, seen);

		if (!target) {
			continue;
		}

		for (const member of target.group) {
			seen.add(member);
		}

		const drop = findDrop({ target, items, initial });

		if (drop) {
			guides.push(drop.guide);
		}
	}

	return guides;
}
