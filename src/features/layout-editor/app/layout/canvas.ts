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
}
export type Layout<ElementType = HTMLElement> = Map<ElementType, Patch>;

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
		current.restore = render(layout, positions(layout));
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
			paint(next);
			const result = targets ? align(next, targets) : next;

			if (result !== next) {
				paint(result);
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
