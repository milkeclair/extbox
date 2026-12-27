import type { Box } from "@web/geometry/snapshot";
import { scrollPosition } from "@web/scroll/position";
import { applyGrid } from "../grid/apply";
import { applyWidth } from "../similarity/apply";
import type { Layout, Patch } from "./canvas";

import { paint } from "./paint";

// 配置後も元の行・列が消費していた寸法を保ち、範囲外の後続要素を動かさない。
function reserve(node: HTMLElement, box: Box) {
	const original = node.getBoundingClientRect();
	const style = getComputedStyle(node);

	return {
		right:
			(Number.parseFloat(style.marginRight) || 0) + original.width - box.width,
		bottom:
			(Number.parseFloat(style.marginBottom) || 0) +
			original.height -
			box.height,
	};
}

export function render(layout: Layout, targets: Map<HTMLElement, Box>) {
	const cleanups: (() => void)[] = [];
	const restoreScroll = scrollPosition();
	function restore() {
		const previous = scrollPosition();

		for (const undo of cleanups.reverse()) {
			undo();
		}

		previous();
	}
	try {
		const spaces = new Map(
			[...targets].map(([node, box]) => [node, reserve(node, box)]),
		);

		for (const [node, patch] of layout) {
			if (!node.isConnected) {
				continue;
			}

			renderNode(node, {
				cleanups,
				space: spaces.get(node),
				box: targets.get(node),
				patch,
			});
		}

		// flex/grid が寸法を反映した後に実測し、DOM を付け替えずに差分だけ移動する。
		restoreScroll();
		const shifts = [...targets].map(([node, box]) => {
			const { x, y } = node.getBoundingClientRect();

			return { node, x: box.x - x, y: box.y - y };
		});

		for (const { node, x, y } of shifts) {
			cleanups.push(paint(node, { box: { x, y } }));
		}

		restoreScroll();

		return restore;
	} catch (error) {
		restore();
		throw error;
	}
}

function renderNode(
	node: HTMLElement,
	{
		patch,
		cleanups,
		box,
		space,
	}: {
		cleanups: (() => void)[];
		patch: Patch;
		box?: Box;
		space?: ReturnType<typeof reserve>;
	},
) {
	const style = box
		? {
				hidden: patch.hidden,
				box: { width: box.width, height: box.height },
				scroll: patch.scroll,
				reserve: space,
			}
		: patch;

	if (patch.collection?.grid) {
		cleanups.push(applyGrid(node, patch.collection.grid));
	}

	for (const rule of patch.collection?.widths ?? []) {
		cleanups.push(applyWidth(node, rule));
	}

	if (patch.box || patch.hidden || patch.scroll || box) {
		cleanups.push(paint(node, style));
	}
}
