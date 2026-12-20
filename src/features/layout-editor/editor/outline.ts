import { type Box, geometry } from "../layout/geometry";
import type { Surface } from "./surface";

function fit(node: HTMLElement, rect: Box) {
	Object.assign(node.style, {
		left: `${rect.x}px`,
		top: `${rect.y}px`,
		width: `${rect.width}px`,
		height: `${rect.height}px`,
	});
}

// 長い列でも左右の境界を画面内でつかめるよう、表示部分の中央に寄せる。
function placeHandles(frame: HTMLElement, box: Box) {
	const top = Math.max(0, box.y);
	const bottom = Math.min(innerHeight, box.y + box.height);
	const middle = (top + bottom) / 2 - box.y;
	frame.style.setProperty("--middle", `${middle}px`);
}

interface OutlineOptions {
	ui: Surface;
	items: HTMLElement[];
	isHovered?: boolean;
	target?: Box;
	label?: string;
}

export function outline({
	ui,
	items,
	isHovered = false,
	target,
	label,
}: OutlineOptions) {
	ui.frame.hidden = !items.length;
	ui.frame.classList.toggle("hover", isHovered);
	ui.hints.replaceChildren();

	if (!items.length) {
		return;
	}

	const [first] = items;
	const box = geometry.bounds(
		items.map((item) => item.getBoundingClientRect()),
	);
	fit(ui.frame, box);
	placeHandles(ui.frame, box);
	const name = first.localName + (first.id ? `#${first.id}` : "");
	ui.tag.textContent = `${items.length > 1 ? `${items.length} 件` : name}　${Math.round(box.width)} × ${Math.round(box.height)}`;

	for (const node of items.length > 1 ? items : []) {
		const hint = document.createElement("div");
		fit(hint, node.getBoundingClientRect());
		ui.hints.append(hint);
	}

	preview({ ui, label, target });
}

function preview({
	ui,
	label,
	target,
}: Pick<OutlineOptions, "ui" | "label" | "target">) {
	if (label) {
		ui.say(
			target
				? `${label}　${Math.round(target.width)} × ${Math.round(target.height)}`
				: label,
		);
	}

	if (target) {
		const hint = document.createElement("div");
		hint.className = "drop";
		fit(hint, target);
		ui.hints.append(hint);
	}
}
