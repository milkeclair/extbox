import type { Box } from "../../geometry/snapshot";
import type { Patch } from "../canvas";

export function paint(
	node: HTMLElement,
	patch: Pick<Patch, "hidden" | "scroll" | "box"> & {
		reserve?: { right: number; bottom: number };
	},
) {
	const saved = new Map<string, [string, string]>();
	const set = (name: string, value: string) => {
		saved.set(name, [
			node.style.getPropertyValue(name),
			node.style.getPropertyPriority(name),
		]);
		node.style.setProperty(name, value, "important");
	};
	position(patch.box ?? {}, set);
	dimensions(patch.box ?? {}, set);

	if (patch.reserve) {
		set("margin-right", `${patch.reserve.right}px`);
		set("margin-bottom", `${patch.reserve.bottom}px`);
	}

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

function position(patch: Partial<Box>, set: SetStyle) {
	set("transition-property", "none");

	if (patch.x || patch.y) {
		set("translate", `${patch.x ?? 0}px ${patch.y ?? 0}px`);
	}
}

function dimensions(patch: Partial<Box>, set: SetStyle) {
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
}

function appearance(patch: Pick<Patch, "hidden" | "scroll">, set: SetStyle) {
	if (patch.scroll) {
		set("overflow-x", "auto");
		set("overflow-y", "auto");
	}

	if (patch.hidden) {
		set("display", "none");
	}
}
