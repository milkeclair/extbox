import type { Guide } from "../../../layout/compute/move/drop";
import css from "./guides.css" with { type: "text" };

const labelWidth = 90;
const labelHeight = 40;
const offset = 16;
const diameter = 26;

function region(guide: Guide) {
	const { box, inset, active, axis, available } = guide;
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

	for (const side of available) {
		const color = side === "center" ? "swap" : "insert";
		style.setProperty(
			`--${side}`,
			active === side ? `var(--active-${color})` : `var(--${color})`,
		);
	}

	if (axis) {
		node.dataset.axis = axis;
	}

	const height =
		Math.min(innerHeight, box.y + box.height - inset.height) -
		Math.max(0, box.y + inset.height);

	if (
		available.includes("center") &&
		box.width >= labelWidth &&
		height >= labelHeight
	) {
		const label = document.createElement("span");
		label.textContent = "入れ替え";
		label.style.top = `${Math.max(0, -box.y - inset.height) + height / 2}px`;
		node.append(label);
	}

	return node;
}

export function guides(layer: HTMLElement) {
	const style = document.createElement("style");
	style.textContent = css;
	const candidates = document.createElement("div");
	const focus = document.createElement("div");
	const spinner = document.createElement("div");
	spinner.id = "spinner";
	spinner.hidden = true;
	layer.append(style, candidates, focus, spinner);
	const displayed: { guide?: Guide } = {};

	function show(
		guide?: Guide,
		pointer?: { event: PointerEvent; waiting: boolean },
	) {
		layer.classList.toggle("drag", Boolean(pointer));
		candidates.hidden = Boolean(guide);
		spinner.hidden = !pointer?.waiting;

		if (pointer?.waiting) {
			const point = pointer.event;
			spinner.style.left = `${Math.min(innerWidth - diameter, point.clientX + offset)}px`;
			spinner.style.top = `${Math.min(innerHeight - diameter, point.clientY + offset)}px`;
		}

		if (guide !== displayed.guide) {
			displayed.guide = guide;
			focus.replaceChildren(...(guide ? [region(guide)] : []));
		}
	}

	return {
		list: (zones: Guide[]) => candidates.replaceChildren(...zones.map(region)),
		show,
		clear() {
			show();
			candidates.replaceChildren();
		},
	};
}
