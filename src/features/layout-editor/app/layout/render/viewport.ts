import type { Layout } from "../canvas";
import { positions } from "../compute/positions";
import { render } from "./apply";
import { overlaps } from "./overlaps";

interface Block {
	node: HTMLElement;
	before: DOMRect;
	after: DOMRect;
}

// ページ自身が作る重なりや横スクロールは、編集による崩れと区別する。
function conflicts(blocks: Block[], width: number) {
	const page = document.documentElement;

	if (page.scrollWidth > width + 1) {
		return true;
	}

	return blocks.some(({ node, before, after }, index) => {
		if (
			after.width &&
			(after.left < Math.min(0, before.left) - 1 ||
				after.right > Math.max(page.clientWidth, before.right) + 1)
		) {
			return true;
		}

		return blocks.some(
			(other, position) =>
				position < index &&
				!node.contains(other.node) &&
				!other.node.contains(node) &&
				!overlaps(before, other.before) &&
				overlaps(after, other.after),
		);
	});
}

export function viewport(layout: Layout, referenceWidth: number) {
	const boxes = new Map(
		[...layout.keys()]
			.filter((node) => node.isConnected)
			.map((node) => [node, node.getBoundingClientRect()]),
	);
	const targets = positions(layout, boxes);
	const check =
		window.innerWidth < referenceWidth &&
		[...layout.values()].some(
			(patch) => (patch.box && !patch.box.free) || patch.flow !== undefined,
		);
	const width = check ? document.documentElement.scrollWidth : 0;
	const restore = render(layout, targets);

	if (!check) {
		return { restore, targets };
	}

	const blocks = [...boxes]
		.filter(([node]) => !layout.get(node)?.box?.free)
		.map(([node, before]) => ({
			node,
			before,
			after: node.getBoundingClientRect(),
		}));

	if (!conflicts(blocks, width)) {
		return { restore, targets };
	}

	// 元の寸法は履歴に残し、画面が広がったときに同じ配置を再試行する。
	restore();
	targets.clear();
	const natural = new Map(
		[...layout].map(
			([node, { box, flow, ...patch }]) => [node, patch] as const,
		),
	);

	return { restore: render(natural, targets), targets };
}
