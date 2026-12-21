import type { Scope } from "../editor/ui/mode";
import type { Layout } from "./canvas";
import { flowMembers } from "./compute/members";
import { findDrop, type Guide } from "./compute/move/drop";
import { ancestors } from "./selection/element/ancestors";
import { dropTarget } from "./selection/target";

interface Options {
	host: Scope;
	items: HTMLElement[];
	initial: Layout;
}

// ページ全体の走査を避け、選択した枝の隣から画面内の候補を探す。
const maxGuides = 8;

function* neighbors(first: HTMLElement) {
	for (const node of ancestors(first)) {
		for (const child of node.parentElement?.children ?? []) {
			if (child === node || !(child instanceof HTMLElement)) {
				continue;
			}

			yield child;

			if (node !== first) {
				yield* [...child.children].filter((el) => el instanceof HTMLElement);
			}
		}
	}
}

function midpoint(node: HTMLElement) {
	const rect = node.getBoundingClientRect();
	const left = Math.max(0, rect.left);
	const right = Math.min(innerWidth, rect.right);
	const top = Math.max(0, rect.top);
	const bottom = Math.min(innerHeight, rect.bottom);

	if (left < right && top < bottom) {
		return { x: (left + right) / 2, y: (top + bottom) / 2 };
	}
}

export function nearby({ host, items, initial }: Options) {
	const { pick } = dropTarget({ host, items, managed: flowMembers(initial) });
	const seen = new Set(items);
	const guides: Guide[] = [];

	for (const node of neighbors(items[0])) {
		if (seen.has(node)) {
			continue;
		}

		const point = midpoint(node);
		const target = point && pick(point);

		if (!target || seen.has(target.node)) {
			continue;
		}

		for (const member of target.group) {
			seen.add(member);
		}

		const drop = findDrop({ target, items, initial });

		if (drop) {
			guides.push(drop.guide);
		}

		if (guides.length === maxGuides) {
			break;
		}
	}

	return guides;
}
