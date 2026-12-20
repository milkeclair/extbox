import type { Patch } from "./canvas";

export function paint(node: HTMLElement, patch: Patch) {
	const saved = new Map<string, [string, string]>();
	const set = (name: string, value: string) => {
		saved.set(name, [
			node.style.getPropertyValue(name),
			node.style.getPropertyPriority(name),
		]);
		node.style.setProperty(name, value, "important");
	};
	position(patch, set);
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

type SetStyle = (name: string, value: string) => void;

function position(patch: Patch, set: SetStyle) {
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
