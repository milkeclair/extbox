import { visibleBounds } from "@web/geometry/visible";
import type { Surface } from "./surface";

type Box = Pick<DOMRect, "x" | "y" | "width" | "height">;

function fit(node: HTMLElement, rect: Box) {
	Object.assign(node.style, {
		left: `${rect.x}px`,
		top: `${rect.y}px`,
		width: `${rect.width}px`,
		height: `${rect.height}px`,
	});
}

// 長い列でも左右の境界を画面内でつかめるよう、表示部分の中央に寄せる。
function placeHandles(
	frame: HTMLElement,
	{ box, shown }: { box: Box; shown: Box },
) {
	const middle = shown.y + shown.height / 2 - box.y;
	frame.style.setProperty("--middle", `${middle}px`);
}

function clipFrame(
	frame: HTMLElement,
	{ box, shown }: { box: Box; shown: Box },
) {
	const clip = [
		shown.y - box.y,
		box.x + box.width - shown.x - shown.width,
		box.y + box.height - shown.y - shown.height,
		shown.x - box.x,
	];
	const handleSpace = 12;
	const edges = clip.map((value) => `${value > 0 ? value : -handleSpace}px`);

	frame.style.clipPath = clip.some((value) => value > 0)
		? `inset(${edges.join(" ")})`
		: "";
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
	ui.overlay.frame.hidden = true;
	ui.overlay.frame.classList.toggle("hover", isHovered);
	ui.overlay.hints.replaceChildren();

	const visible = visibleBounds();
	const boxes = items.flatMap((item) => visible(item) ?? []);

	if (!boxes.length) {
		return;
	}

	ui.overlay.frame.hidden = false;
	const box = ui.overlay.bounds(
		items.map((item) => item.getBoundingClientRect()),
	);
	const shown = ui.overlay.bounds(boxes);
	fit(ui.overlay.frame, box);
	clipFrame(ui.overlay.frame, { box, shown });
	placeHandles(ui.overlay.frame, { box, shown });

	ui.overlay.tag.textContent = `${items.length > 1 ? `${items.length} 件　` : ""}${Math.round(box.width)} × ${Math.round(box.height)}`;

	drawHints(ui.overlay.hints, items.length > 1 ? boxes : []);
	preview({ ui, label, target });
}

function drawHints(layer: HTMLElement, boxes: Box[]) {
	for (const rect of boxes) {
		const hint = document.createElement("div");
		fit(hint, rect);
		layer.append(hint);
	}
}

function preview({
	ui,
	label,
	target,
}: {
	ui: Pick<Surface, "say" | "overlay">;
	label?: string;
	target?: Box;
}) {
	if (label) {
		ui.say(label, "silent");
	}

	if (target) {
		const hint = document.createElement("div");
		hint.className = "drop";
		fit(hint, target);
		ui.overlay.hints.append(hint);
	}
}
