import { elementKey } from "@ui/layouts/overlay/elementKey";
import { Handles } from "@ui/layouts/overlay/Handles";
import { visibleBounds } from "@web/geometry/visible";
import type { CSSProperties } from "react";
import type { Surface } from "./surface";

type Box = Pick<DOMRect, "x" | "y" | "width" | "height">;

function fit({ x, y, width, height }: Box) {
	return { left: x, top: y, width, height };
}

function frameStyle(
	box: Box,
	shown: Box,
): CSSProperties & { "--middle": string } {
	const clip = [
		shown.y - box.y,
		box.x + box.width - shown.x - shown.width,
		box.y + box.height - shown.y - shown.height,
		shown.x - box.x,
	];
	const handleSpace = 12;
	const edges = clip.map((value) => `${value > 0 ? value : -handleSpace}px`);
	const clipPath = clip.some((value) => value > 0)
		? `inset(${edges.join(" ")})`
		: undefined;
	const middle = shown.y + shown.height / 2 - box.y;

	return { ...fit(box), clipPath, "--middle": `${middle}px` };
}

interface OutlineOptions {
	ui: Pick<Surface, "display" | "overlay" | "say">;
	items: HTMLElement[];
	isHovered?: boolean;
	target?: Box;
	label?: string;
}

export function outline({
	ui,
	items,
	isHovered,
	target,
	label,
}: OutlineOptions) {
	const visible = visibleBounds();
	const boxes = items.flatMap((item) => {
		const rect = visible(item);

		return rect ? [{ rect, item }] : [];
	});

	if (!boxes.length) {
		ui.display("outline", null);

		return;
	}

	const box = ui.overlay.bounds(
		items.map((item) => item.getBoundingClientRect()),
	);
	const shown = ui.overlay.bounds(boxes.map(({ rect }) => rect));
	const count = items.length > 1 ? `${items.length} 件　` : "";

	if (label) {
		ui.say(label, "silent");
	}

	ui.display(
		"outline",
		<>
			<div id="hints">
				{items.length > 1 &&
					boxes.map(({ rect, item }) => (
						<div key={elementKey(item)} style={fit(rect)} />
					))}
				{target && <div className="drop" style={fit(target)} />}
			</div>
			<div
				id="frame"
				className={isHovered ? "hover" : undefined}
				style={frameStyle(box, shown)}
			>
				<span>
					{count}
					{Math.round(box.width)} × {Math.round(box.height)}
				</span>
				<Handles />
			</div>
		</>,
	);
}
