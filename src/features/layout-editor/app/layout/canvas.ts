import { settle } from "@ui/interactions/motion/settle";
import type { Box } from "@web/geometry/snapshot";
import type { Tile } from "./compute/flow/arrange";
import { align } from "./render/align";
import { fits } from "./render/fits";
import { overlaps } from "./render/overlaps";
import { viewport } from "./render/viewport";
import type { WidthRule } from "./similarity/apply";

export interface Patch {
	widths?: WidthRule[];
	box?: Partial<Box> & { free?: boolean };
	hidden?: boolean;
	flow?: Tile;
	scroll?: boolean;
	group?: string;
	locked?: boolean;
}
export type Layout<ElementType = HTMLElement> = ReadonlyMap<ElementType, Patch>;

interface Transition {
	changed: HTMLElement[];
	before: DOMRect[];
	animations: Map<HTMLElement, Animation>;
}

interface ApplyOptions {
	shouldAnimate?: boolean;
	targets?: Map<HTMLElement, Box>;
}

function animate({ changed, before, animations }: Transition) {
	const after = changed.map((node) => node.getBoundingClientRect());

	const moving = changed.filter(
		(_node, index) =>
			before[index].x !== after[index].x || before[index].y !== after[index].y,
	);

	for (const [index, node] of changed.entries()) {
		if (
			!before[index].width ||
			moving.some((parent) => parent !== node && parent.contains(node))
		) {
			continue;
		}

		const animation = settle({
			element: node,
			from: before[index],
			to: after[index],
		});

		if (animation) {
			animations.set(node, animation);
			animation.onfinish = () => animations.delete(node);
		}
	}
}

function cancelAnimations(animations: Map<HTMLElement, Animation>) {
	for (const animation of animations.values()) {
		animation.cancel();
	}

	animations.clear();
}

function changedNodes(current: Layout, next: Layout) {
	return [...new Set([...current.keys(), ...next.keys()])].filter(
		(node) => current.get(node) !== next.get(node),
	);
}

export function canvas() {
	const animations = new Map<HTMLElement, Animation>();
	const current: { layout: Layout; restore?: () => void; width: number } = {
		width: window.innerWidth,
		layout: new Map(),
	};

	const stop = () => cancelAnimations(animations);

	function paint(layout: Layout, mode: "preview" | "restore" = "restore") {
		current.restore?.();
		current.restore = undefined;

		if (mode === "preview" || !current.layout.size) {
			current.width = window.innerWidth;
		}

		const { restore, targets } = viewport(layout, current.width);
		current.restore = restore;

		return targets;
	}

	function preview(layout: Layout) {
		paint(layout);
		const restore = current.restore;

		return () => {
			if (current.restore === restore) {
				paint(current.layout);
			}
		};
	}

	function apply(
		next: Layout,
		{ shouldAnimate = false, targets }: ApplyOptions = {},
	) {
		const changed = shouldAnimate ? changedNodes(current.layout, next) : [];
		const before = changed.map((node) => node.getBoundingClientRect());
		stop();
		try {
			const planned = paint(next, targets ? "preview" : "restore");
			const result = targets ? align(next, targets) : next;

			if (result !== next) {
				paint(result, "preview");
			}

			if (!matches(result, { targets, planned })) {
				paint(current.layout);

				return;
			}

			if (shouldAnimate) {
				animate({ changed, before, animations });
			}

			current.layout = result;

			return result;
		} catch {
			stop();
			paint(current.layout);

			return;
		}
	}

	return {
		apply,
		preview,
		stop,
		get moving() {
			return animations.size > 0;
		},
		get layout() {
			return current.layout;
		},
	};
}

function matches(
	layout: Layout,
	{
		planned,
		targets = planned,
	}: {
		planned: Map<HTMLElement, Box>;
		targets?: Map<HTMLElement, Box>;
	},
) {
	const boxes: Box[] = [];

	for (const [node, target] of targets) {
		if (layout.get(node)?.hidden) {
			continue;
		}

		const actual = node.getBoundingClientRect();
		const size = planned.has(node) ? target : layout.get(node)?.box;

		if (!fits(actual, { target, size })) {
			return false;
		}

		if (layout.get(node)?.box?.free) {
			continue;
		}

		if (boxes.some((box) => overlaps(actual, box))) {
			return false;
		}

		boxes.push(actual);
	}

	return true;
}
