import { positions } from "../regions/positions";
import { render } from "./apply";
import type { Layout } from "./canvas";
import { flexible } from "./flexible";
import { matches } from "./matches";
import { overlaps } from "./overlaps";

type Boxes = Map<HTMLElement, DOMRect>;

interface Block {
	node: HTMLElement;
	before: DOMRect;
	after: DOMRect;
}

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

function overflow(node: HTMLElement) {
	const parent = node.parentElement;

	if (!parent?.clientWidth) {
		return 0;
	}

	return Math.max(0, node.getBoundingClientRect().width - parent.clientWidth);
}

function attempt(layout: Layout, boxes: Boxes) {
	const targets = positions(layout, boxes);
	const pageWidth = document.documentElement.scrollWidth;
	const limits = [...boxes]
		.filter(([node]) => !layout.get(node)?.box?.free)
		.map(([node, before]) => ({ node, before, excess: overflow(node) }));
	const restore = render(layout, targets);
	const blocks = limits.map((block) => ({
		...block,
		after: block.node.getBoundingClientRect(),
	}));

	if (
		!conflicts(blocks, pageWidth) &&
		!blocks.some(
			({ node, excess }) => !targets.has(node) && overflow(node) > excess + 1,
		) &&
		matches(layout, { planned: targets })
	) {
		return { restore, targets };
	}

	restore();
}

export function viewport(layout: Layout, mode: "preview" | "restore") {
	const boxes: Boxes = new Map();

	for (const node of layout.keys()) {
		const box = node.getBoundingClientRect();

		if (node.isConnected && box.width && box.height) {
			boxes.set(node, box);
		}
	}

	const changes = [...layout.values()];

	if (
		mode === "preview" ||
		!changes.some(
			(patch) => patch.flow !== undefined || (patch.box && !patch.box.free),
		)
	) {
		const targets = positions(layout, boxes);

		return { restore: render(layout, targets), targets };
	}

	// 復元時は初回表示も検査し、収まらないときだけ固定寸法を外して分割比を使う。
	const fixed = attempt(layout, boxes);

	if (fixed) {
		return fixed;
	}

	const responsive = flexible(layout);
	const resized = attempt(responsive, boxes);

	if (resized) {
		return resized;
	}

	const targets: ReturnType<typeof positions> = new Map();

	return { restore: render(responsive, targets), targets };
}
