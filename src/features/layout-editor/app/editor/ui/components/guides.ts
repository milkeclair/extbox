import { progress } from "@ui/components/feedback/progress";
import ring from "@ui/components/feedback/progress.css" with { type: "text" };
import type { Guide } from "../../../layout/compute/move/drop";
import css from "./guides.css" with { type: "text" };

const labelWidth = 56;
const labelHeight = 40;
const offset = 16;
const diameter = 32;

function region(guide: Guide) {
	const { box, inset, axis, available } = guide;
	const node = document.createElement("div");
	node.className = "zone";
	const style = node.style;
	Object.assign(style, {
		left: `${box.x}px`,
		top: `${box.y}px`,
		width: `${box.width}px`,
		height: `${box.height}px`,
		borderWidth: `${inset.height}px ${inset.width}px`,
	});

	style.setProperty("--dx", `${inset.width}px`);
	style.setProperty("--dy", `${inset.height}px`);

	for (const side of available) {
		const color = side === "center" ? "swap" : "insert";

		if (side !== "center") {
			const mark = document.createElement("i");
			mark.className = side;
			node.append(mark);
		}

		style.setProperty(`--${side}`, `var(--${color})`);
	}

	if (axis) {
		node.dataset.axis = axis;
	}

	if (available.includes("center")) {
		addSwap(node, { box, inset });
	}

	return node;
}

function addSwap(
	node: HTMLElement,
	{ box, inset }: Pick<Guide, "box" | "inset">,
) {
	const left = Math.max(0, box.x + inset.width);
	const right = Math.min(innerWidth, box.x + box.width - inset.width);
	const height =
		Math.min(innerHeight, box.y + box.height - inset.height) -
		Math.max(0, box.y + inset.height);

	if (right - left >= labelWidth && height >= labelHeight) {
		const label = document.createElement("span");
		label.textContent = "⇄";
		label.style.left = `${(left + right) / 2 - box.x - inset.width}px`;
		label.style.top = `${Math.max(0, -box.y - inset.height) + height / 2}px`;
		node.append(label);
	}
}

export function guides(layer: HTMLElement) {
	const style = document.createElement("style");
	style.textContent = css + ring;
	const candidates = document.createElement("div");
	const spinner = document.createElement("div");
	spinner.id = "spinner";
	spinner.hidden = true;
	layer.append(style, candidates, spinner);
	const displayed: { guide?: Guide; node?: HTMLElement } = {};
	const nodes = new Map<Guide["box"], HTMLElement>();

	function list(zones: Guide[]) {
		nodes.clear();

		for (const zone of zones) {
			nodes.set(zone.box, region(zone));
		}

		candidates.replaceChildren(...nodes.values());
	}

	function show(
		guide?: Guide,
		pointer?: { event: PointerEvent; waiting: boolean },
	) {
		layer.classList.toggle("drag", Boolean(pointer));

		spinner.hidden = !pointer?.waiting;
		candidates.hidden = Boolean(guide && !pointer?.waiting);

		if (pointer?.waiting) {
			const point = pointer.event;
			spinner.style.left = `${Math.min(innerWidth - diameter, point.clientX + offset)}px`;
			spinner.style.top = `${Math.min(innerHeight - diameter, point.clientY + offset)}px`;
		}

		if (guide !== displayed.guide) {
			displayed.guide = guide;
			displayed.node?.removeAttribute("data-active");
			displayed.node = guide && nodes.get(guide.box);

			if (displayed.node && guide?.active) {
				displayed.node.dataset.active = guide.active;
				spinner.replaceChildren(progress());
			}
		}
	}

	return {
		list,
		show,
		clear() {
			show();
			list([]);
		},
	};
}
