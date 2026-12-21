import type { Patch } from "../canvas";
import type { Box } from "../snapshot";
import { fitPlayer } from "./player";

export function paint(
	node: HTMLElement,
	patch: Pick<Patch, "hidden" | "scroll" | "box"> & {
		reserve?: { right: number; bottom: number };
	},
) {
	const { set, restore } = inline(node);
	const box = patch.box ?? {};
	const player = fitPlayer(node, box);
	const wrapper = player && inline(player.wrapper);

	if (!patch.scroll && clips(node, box)) {
		set("overflow-x", "clip");
		set("overflow-y", "clip");
	}

	if (player && wrapper) {
		for (const [key, value] of Object.entries(player.styles)) {
			wrapper.set(key, value);
		}
	}

	position({ node, box }, set);
	dimensions(box, set);

	if (patch.reserve) {
		set("margin-right", `${patch.reserve.right}px`);
		set("margin-bottom", `${patch.reserve.bottom}px`);
	}

	appearance(patch, set);

	return () => {
		wrapper?.restore();
		restore();
	};
}

function clips(node: HTMLElement, box: Partial<Box>) {
	if (!box.width && !box.height) {
		return false;
	}

	const original = node.getBoundingClientRect();
	const shrinks =
		(box.width ?? original.width) < original.width - 1 ||
		(box.height ?? original.height) < original.height - 1;

	return shrinks && getComputedStyle(node).overflow === "visible";
}

function inline(node: HTMLElement) {
	const saved = new Map<string, [string, string]>();
	const set = (name: string, value: string) => {
		saved.set(name, [
			node.style.getPropertyValue(name),
			node.style.getPropertyPriority(name),
		]);
		node.style.setProperty(name, value, "important");
	};

	function restore() {
		for (const [key, [value, priority]] of [...saved].reverse()) {
			if (value) {
				node.style.setProperty(key, value, priority);
			} else {
				node.style.removeProperty(key);
			}
		}
	}

	return { set, restore };
}

type SetStyle = (name: string, value: string) => void;

function position(
	{ node, box }: { node: HTMLElement; box: Partial<Box> },
	set: SetStyle,
) {
	set("transition-property", "none");

	if (!box.x && !box.y) {
		return;
	}

	const style = getComputedStyle(node);
	const x = box.x ?? 0;
	const y = box.y ?? 0;

	// translate を親に付けると fixed の子までページと一緒に流れる。
	if (style.position === "static" || style.position === "relative") {
		const left =
			style.position === "relative" ? Number.parseFloat(style.left) || 0 : 0;
		const top =
			style.position === "relative" ? Number.parseFloat(style.top) || 0 : 0;
		set("position", "relative");
		set("left", `${left + x}px`);
		set("top", `${top + y}px`);

		return;
	}

	set("translate", `${x}px ${y}px`);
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
