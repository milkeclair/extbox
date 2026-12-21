import type { Tile } from "../geometry/flow/arrange";
import type { Box } from "../geometry/snapshot";
import { positions } from "./compute/positions";
import { render } from "./render/apply";
import { settle } from "./render/settle";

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

	function apply(next: Layout, { shouldAnimate = false }: ApplyOptions = {}) {
		const changed = [
			...new Set([...current.layout.keys(), ...next.keys()]),
		].filter((node) => current.layout.get(node) !== next.get(node));
		const before = shouldAnimate
			? changed.map((node) => node.getBoundingClientRect())
			: [];

		for (const animation of animations.values()) {
			animation.cancel();
		}

		animations.clear();
		current.restore?.();
		current.restore = render(next, positions(next));

		current.layout = next;

		if (!shouldAnimate) {
			return;
		}

		animate({ changed, before, animations });
	}

	return {
		apply,
		get moving() {
			return animations.size > 0;
		},
		get layout() {
			return current.layout;
		},
		stop() {
			for (const animation of animations.values()) {
				animation.cancel();
			}

			animations.clear();
		},
	};
}
