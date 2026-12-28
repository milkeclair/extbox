import { settle } from "@ui/interactions/motion/settle";
import type { Box } from "@web/geometry/snapshot";
import type { Tile } from "../flow/arrange";
import type { GridRule } from "../grid/rule";
import type { WidthRule } from "../similarity/apply";
import { align } from "./align";
import { matches } from "./matches";
import { viewport } from "./viewport";

export interface Collection {
	widths?: WidthRule[];
	grid?: GridRule;
}

export interface Patch {
	collection?: Collection;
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
	const current: { layout: Layout } = { layout: new Map() };

	const stop = () => cancelAnimations(animations);

	const { paint, preview } = painter(current);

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

function painter(current: { layout: Layout }) {
	const surface: { restore?: () => void; width: number } = {
		width: window.innerWidth,
	};

	function paint(layout: Layout, mode: "preview" | "restore" = "restore") {
		const offsets = [...layout].flatMap(([node, patch]) =>
			patch.collection?.grid?.direction === "horizontal" && node.scrollLeft
				? [{ node, left: node.scrollLeft }]
				: [],
		);
		surface.restore?.();
		surface.restore = undefined;

		if (mode === "preview" || !current.layout.size) {
			surface.width = window.innerWidth;
		}

		const { restore, targets } = viewport(layout, surface.width);
		surface.restore = restore;

		for (const { node, left } of offsets) {
			node.scrollLeft = left;
		}

		return targets;
	}

	function preview(layout: Layout) {
		paint(layout);
		const restore = surface.restore;

		return () => {
			if (surface.restore === restore) {
				paint(current.layout);
			}
		};
	}

	return { paint, preview };
}
