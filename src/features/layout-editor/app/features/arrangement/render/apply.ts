import { boxBounds } from "../../geometry/bounds";
import type { Box } from "../../geometry/snapshot";
import type { Layout } from "../canvas";
import { tileLeaves } from "../flow/arrange";
import { rectangles } from "../flow/rectangles";
import { paint } from "./paint";

function positions(layout: Layout) {
	const nodes = [...layout.keys()];
	const targets = new Map<HTMLElement, Box>();

	for (const { flow } of layout.values()) {
		if (flow === undefined) {
			continue;
		}

		const members = tileLeaves(flow).map((index) => nodes[index]);

		if (members.some((node) => !node?.isConnected)) {
			continue;
		}

		const area = boxBounds(members.map((node) => node.getBoundingClientRect()));
		const placements = rectangles(flow, area);

		if (placements.some(([, box]) => box.width < 1 || box.height < 1)) {
			continue;
		}

		for (const [index, box] of placements) {
			const node = nodes[index];
			const patch = layout.get(node)?.box;

			// 隣との分割線がない外辺では、配置枠内の個別のサイズ変更を反映する。
			targets.set(node, {
				x: box.x + (patch?.x ?? 0),
				y: box.y + (patch?.y ?? 0),
				width: patch?.width ?? box.width,
				height: patch?.height ?? box.height,
			});
		}
	}

	return targets;
}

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

export function render(layout: Layout) {
	const targets = positions(layout);
	const cleanups: (() => void)[] = [];
	const spaces = new Map(
		[...targets].map(([node, box]) => [node, reserve(node, box)]),
	);

	for (const [node, patch] of layout) {
		if (!node.isConnected) {
			continue;
		}

		const box = targets.get(node);
		const style = box
			? {
					hidden: patch.hidden,
					box: { width: box.width, height: box.height },
					scroll: patch.scroll ?? true,
					reserve: spaces.get(node),
				}
			: patch;
		cleanups.push(paint(node, style));
	}

	// flex/grid が寸法を反映した後に実測し、DOM を付け替えずに差分だけ移動する。
	const shifts = [...targets].map(([node, box]) => {
		const { x, y } = node.getBoundingClientRect();

		return { node, x: box.x - x, y: box.y - y };
	});

	for (const { node, x, y } of shifts) {
		cleanups.push(paint(node, { box: { x, y } }));
	}

	return () => {
		for (const restore of cleanups.reverse()) {
			restore();
		}
	};
}
