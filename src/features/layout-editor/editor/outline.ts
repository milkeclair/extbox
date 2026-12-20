import type { Box } from "../layout/geometry";
import type { Surface } from "./surface";

function fit(node: HTMLElement, rect: Box) {
	Object.assign(node.style, {
		left: `${rect.x}px`,
		top: `${rect.y}px`,
		width: `${rect.width}px`,
		height: `${rect.height}px`,
	});
}

export function outline(
	ui: Surface,
	items: HTMLElement[],
	hover = false,
	target?: Box,
) {
	ui.frame.hidden = !items.length;
	ui.frame.classList.toggle("hover", hover);
	ui.hints.replaceChildren();
	if (!items.length) {
		return;
	}
	const [first, ...others] = items;
	const box = first.getBoundingClientRect();
	fit(ui.frame, box);
	const name = first.localName + (first.id ? `#${first.id}` : "");
	ui.tag.textContent = `${items.length > 1 ? `${items.length} 件` : name}　${Math.round(box.width)} × ${Math.round(box.height)}`;
	for (const node of others) {
		const hint = document.createElement("div");
		fit(hint, node.getBoundingClientRect());
		ui.hints.append(hint);
	}
	if (target) {
		const hint = document.createElement("div");
		hint.className = "drop";
		fit(hint, target);
		ui.hints.append(hint);
	}
}
