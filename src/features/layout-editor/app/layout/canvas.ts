import type { Tile } from "./compute/flow/arrange";
import { positions } from "./compute/positions";
import { align } from "./render/align";
import { render } from "./render/apply";
import { settle } from "./render/settle";
import type { Box } from "./snapshot";

export interface Patch {
	box?: Partial<Box>;
	hidden?: boolean;
	flow?: Tile;
	scroll?: boolean;
	group?: string;
	locked?: boolean;
	free?: boolean;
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

export function canvas() {
	const animations = new Map<HTMLElement, Animation>();
	const current: { layout: Layout; restore?: () => void } = {
		layout: new Map(),
	};

	function stop() {
		for (const animation of animations.values()) {
			animation.cancel();
		}

		animations.clear();
	}

	function paint(layout: Layout) {
		current.restore?.();
		current.restore = undefined;
		const boxes = new Map(
			[...layout.keys()]
				.filter((node) => node.isConnected)
				.map((node) => [node, node.getBoundingClientRect()]),
		);
		const targets = positions(layout, boxes);
		current.restore = render(layout, targets);

		return targets;
	}

	function apply(
		next: Layout,
		{ shouldAnimate = false, targets }: ApplyOptions = {},
	) {
		const changed = shouldAnimate
			? [...new Set([...current.layout.keys(), ...next.keys()])].filter(
					(node) => current.layout.get(node) !== next.get(node),
				)
			: [];
		const before = changed.map((node) => node.getBoundingClientRect());
		stop();
		try {
			const planned = paint(next);
			const result = targets ? align(next, targets) : next;

			if (result !== next) {
				paint(result);
			}

			if (!matches(result, targets ?? planned)) {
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
		stop,
		get moving() {
			return animations.size > 0;
		},
		get layout() {
			return current.layout;
		},
	};
}

function matches(layout: Layout, targets: Map<HTMLElement, Box>) {
	const boxes: Box[] = [];

	for (const [node, target] of targets) {
		if (layout.get(node)?.hidden) {
			continue;
		}

		const actual = node.getBoundingClientRect();

		if (!fits(actual, target)) {
			return false;
		}

		if (layout.get(node)?.free) {
			continue;
		}

		if (boxes.some((box) => overlaps(actual, box))) {
			return false;
		}

		boxes.push(actual);
	}

	return true;
}

function fits(actual: Box, target: Box) {
	return (
		actual.width > 0 &&
		actual.height > 0 &&
		Math.abs(actual.x - target.x) <= 1 &&
		Math.abs(actual.y - target.y) <= 1 &&
		Math.abs(actual.width - target.width) <= 1 &&
		Math.abs(actual.height - target.height) <= 1
	);
}

function overlaps(first: Box, second: Box) {
	return (
		Math.min(first.x + first.width, second.x + second.width) -
			Math.max(first.x, second.x) >
			1 &&
		Math.min(first.y + first.height, second.y + second.height) -
			Math.max(first.y, second.y) >
			1
	);
}
