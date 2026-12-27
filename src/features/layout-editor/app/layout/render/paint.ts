import type { Box } from "@web/geometry/snapshot";
import { preserve } from "@web/structure/preserve";
import { inline } from "@web/style/inline";
import { dimensions } from "../styles/dimensions";
import type { Patch } from "./canvas";
import { fitPlayer } from "./player";

export function paint(
	node: HTMLElement,
	patch: Pick<Patch, "hidden" | "scroll" | "box"> & {
		reserve?: { right: number; bottom: number };
	},
) {
	const release = preserve(node);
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
		release();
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

function appearance(patch: Pick<Patch, "hidden" | "scroll">, set: SetStyle) {
	if (patch.scroll) {
		set("overflow-x", "auto");
		set("overflow-y", "auto");
	}

	if (patch.hidden) {
		set("display", "none");
	}
}
