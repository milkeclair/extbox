import { settle } from "../interaction/settle";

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

function paint(node: HTMLElement, patch: Patch) {
	const saved = new Map<string, [string, string]>();
	const set = (name: string, value: string) => {
		saved.set(name, [
			node.style.getPropertyValue(name),
			node.style.getPropertyPriority(name),
		]);
		node.style.setProperty(name, value, "important");
	};
	position({ node, patch, set });
	dimensions(patch, set);
	appearance(patch, set);

	return () => {
		for (const [key, [value, priority]] of [...saved].reverse()) {
			if (value) {
				node.style.setProperty(key, value, priority);
			} else {
				node.style.removeProperty(key);
			}
		}
	};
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
		const after = changed.map((node) => node.getBoundingClientRect());
		changed.forEach((node, index) => {
			if (!before[index].width || dragging.includes(node)) {
				return;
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
		});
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

type SetStyle = (name: string, value: string) => void;

interface PositionOptions {
	node: HTMLElement;
	patch: Patch;
	set: SetStyle;
}

function position({ node, patch, set }: PositionOptions) {
	const detached = patch.fixed || patch.collapse;
	set("transition-property", "none");
	if (detached) {
		set("position", patch.fixed ? "fixed" : "absolute");
		set("right", "auto");
		set("bottom", "auto");
		set("top", "0");
		set("left", "0");
		for (const side of ["top", "right", "bottom", "left"]) {
			set(`margin-${side}`, "0");
		}
	} else if (
		patch.z !== undefined &&
		getComputedStyle(node).position === "static"
	) {
		set("position", "relative");
	}
	if (patch.x || patch.y || detached) {
		set("translate", `${patch.x ?? 0}px ${patch.y ?? 0}px`);
	}
}

function dimensions(patch: Patch, set: SetStyle) {
	if (patch.width || patch.height) {
		set("box-sizing", "border-box");
	}
	for (const dim of ["width", "height"] as const) {
		const value = patch[dim];
		if (value) {
			set(dim, `${value}px`);
			set(`min-${dim}`, "0");
			set(`max-${dim}`, "none");
		}
	}
	if (patch.width) {
		set("flex-grow", "0");
		set("flex-shrink", "0");
		set("flex-basis", "auto");
	}
	if (patch.scale) {
		set("transform-origin", "top left");
		set("scale", String(patch.scale));
	}
}

function appearance(patch: Patch, set: SetStyle) {
	if (patch.z !== undefined) {
		set("z-index", String(patch.z));
	}
	if (patch.opacity !== undefined) {
		set("opacity", String(patch.opacity));
	}
	if (patch.scroll) {
		set("overflow-x", "auto");
		set("overflow-y", "auto");
	}
	if (patch.reserved) {
		set("visibility", "hidden");
		set("overflow", "hidden");
	}
	if (patch.hidden) {
		set("display", "none");
	}
}
