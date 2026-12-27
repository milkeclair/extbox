import { ancestors } from "@web/traversal/ancestors";
import { place } from "./place";
import type { Cell } from "./regular";
import type { GridRule } from "./rule";

function offset(node: HTMLElement) {
	const transform = getComputedStyle(node).transform;
	const delta = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;

	return node.offsetTop + delta;
}

function viewport(root: HTMLElement) {
	for (const parent of ancestors(root)) {
		if (
			/auto|scroll/.test(getComputedStyle(parent).overflowY) &&
			parent.scrollHeight > parent.clientHeight
		) {
			return {
				height: parent.clientHeight,
				top: parent.getBoundingClientRect().top,
			};
		}
	}

	return { height: window.innerHeight, top: 0 };
}

function start(
	root: HTMLElement,
	{ startY, endY, height }: { startY: number; endY: number; height: number },
) {
	const area = viewport(root);
	const travel = endY - startY - area.height;

	if (travel <= 0 || height >= endY - startY) {
		return startY;
	}

	// 仮想リストが参照するスクロール距離を残し、描画中の範囲だけを詰める。
	const scrolled =
		root.scrollTop + area.top - root.getBoundingClientRect().top - startY;
	const progress = Math.min(1, Math.max(0, scrolled / travel));

	return startY + progress * (endY - startY - height);
}

export function virtual(
	root: HTMLElement,
	{ cells, rule }: { cells: Cell[]; rule: GridRule },
) {
	const { gap, count } = rule;
	const width = (root.clientWidth - gap * (count - 1)) / count;
	const sorted = cells
		.map((cell) => ({ ...cell, y: offset(cell.node) }))
		.sort((first, second) => first.y - second.y);

	for (const { set, full } of sorted) {
		set("box-sizing", "border-box");
		set("min-width", "0px");
		set("width", `${full ? root.clientWidth : width}px`);
	}

	const sizes = sorted.map(({ node }) => node.getBoundingClientRect().height);
	const slots = place(
		sizes.map((size, index) => ({ size, full: sorted[index].full })),
		rule,
	);
	const height = Math.max(
		...slots.map((slot, index) => slot.offset + sizes[index]),
	);
	const last = sorted.length - 1;
	const origin = start(root, {
		startY: sorted[0].y,
		endY: sorted[last].y + sizes[last],
		height,
	});

	for (const [index, { set, y, node }] of sorted.entries()) {
		const slot = slots[index];
		const x = slot.track * (width + gap) - node.offsetLeft;
		set("translate", `${x}px ${origin + slot.offset - y}px`);
	}
}
