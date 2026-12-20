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
export type Layout = Map<HTMLElement, Patch>;

function paint(node: HTMLElement, p: Patch) {
	const saved = new Map<string, [string, string]>();
	const set = (name: string, value: string) => {
		saved.set(name, [
			node.style.getPropertyValue(name),
			node.style.getPropertyPriority(name),
		]);
		node.style.setProperty(name, value, "important");
	};
	const detached = p.fixed || p.collapse;
	set("transition-property", "none");
	if (detached) {
		set("position", p.fixed ? "fixed" : "absolute");
		set("right", "auto");
		set("bottom", "auto");
		set("top", "0");
		set("left", "0");
		for (const side of ["top", "right", "bottom", "left"]) {
			set(`margin-${side}`, "0");
		}
	} else if (
		p.z !== undefined &&
		getComputedStyle(node).position === "static"
	) {
		set("position", "relative");
	}
	if (p.x || p.y || detached) {
		set("translate", `${p.x ?? 0}px ${p.y ?? 0}px`);
	}
	if (p.width || p.height) {
		set("box-sizing", "border-box");
	}
	for (const dim of ["width", "height"] as const) {
		const value = p[dim];
		if (value) {
			set(dim, `${value}px`);
			set(`min-${dim}`, "0");
			set(`max-${dim}`, "none");
		}
	}
	if (p.width) {
		set("flex-grow", "0");
		set("flex-shrink", "0");
		set("flex-basis", "auto");
	}
	if (p.scale) {
		set("transform-origin", "top left");
		set("scale", String(p.scale));
	}
	if (p.z !== undefined) {
		set("z-index", String(p.z));
	}
	if (p.opacity !== undefined) {
		set("opacity", String(p.opacity));
	}
	if (p.scroll) {
		set("overflow-x", "auto");
		set("overflow-y", "auto");
	}
	if (p.reserved) {
		set("visibility", "hidden");
		set("overflow", "hidden");
	}
	if (p.hidden) {
		set("display", "none");
	}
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

export function canvas() {
	const styles = new Map<HTMLElement, () => void>();
	const animations = new Map<HTMLElement, Animation>();
	const current: { layout: Layout } = { layout: new Map() };

	function apply(next: Layout, animate = false, dragging: HTMLElement[] = []) {
		const changed = [
			...new Set([...current.layout.keys(), ...next.keys()]),
		].filter((node) => current.layout.get(node) !== next.get(node));
		const before = animate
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
		if (!animate) {
			return;
		}
		const after = changed.map((node) => node.getBoundingClientRect());
		changed.forEach((node, i) => {
			if (!before[i].width || dragging.includes(node)) {
				return;
			}
			const animation = settle(node, before[i], after[i]);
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
