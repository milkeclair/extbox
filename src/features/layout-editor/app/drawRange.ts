import { range } from "./features/selection/range";
import { outline } from "./ui/components/outline";
import type { Surface } from "./ui/surface";

interface SelectionRange {
	ui: Surface;
	selection: HTMLElement[];
	select: (items: HTMLElement[]) => void;
	start: PointerEvent;
	event: PointerEvent;
}

export function drawRange({
	ui,
	selection,
	select,
	start,
	event,
}: SelectionRange) {
	const { host } = ui;
	const x = Math.min(start.clientX, event.clientX),
		y = Math.min(start.clientY, event.clientY);
	const right = Math.max(start.clientX, event.clientX),
		bottom = Math.max(start.clientY, event.clientY);
	select(range(host, { x, y, right, bottom }));
	outline({
		ui,
		items: selection,
		target: {
			x,
			y,
			width: right - x,
			height: bottom - y,
		},
	});
}
