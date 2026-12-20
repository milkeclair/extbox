import { settle } from "../interaction/settle";
import { paint } from "./paint";

export interface Patch {
	x?: number;
	y?: number;
	width?: number;
	height?: number;
	scale?: number;
	opacity?: number;
	z?: number;
	hidden?: boolean;
	reserved?: boolean;
	fixed?: boolean;
	collapse?: boolean;
	scroll?: boolean;
	group?: string;
	locked?: boolean;
	relative?: boolean;
}
export type Layout<ElementType = HTMLElement> = Map<ElementType, Patch>;

interface Transition {
	changed: HTMLElement[];
	before: DOMRect[];
	dragging: HTMLElement[];
}

interface ApplyOptions {
	shouldAnimate?: boolean;
	dragging?: HTMLElement[];
}

export function canvas() {
	const styles = new Map<HTMLElement, () => void>();
	const animations = new Map<HTMLElement, Animation>();
	const current: { layout: Layout } = { layout: new Map() };

	function apply(
		next: Layout,
		{ shouldAnimate = false, dragging = [] }: ApplyOptions = {},
	) {
		const changed = [
			...new Set([...current.layout.keys(), ...next.keys()]),
		].filter((node) => current.layout.get(node) !== next.get(node));
		const before = shouldAnimate
			? changed.map((node) => node.getBoundingClientRect())
			: [];

		for (const node of changed) {
			animations.get(node)?.cancel();
			animations.delete(node);
			styles.get(node)?.();
			styles.delete(node);
			const patch = next.get(node);

			if (patch && node.isConnected) {
				styles.set(node, paint(node, patch));
			}
		}

		current.layout = next;

		if (!shouldAnimate) {
			return;
		}

		animate({ changed, before, dragging });
	}

	function animate({ changed, before, dragging }: Transition) {
		const after = changed.map((node) => node.getBoundingClientRect());

		for (const [index, node] of changed.entries()) {
			if (!before[index].width || dragging.includes(node)) {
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
