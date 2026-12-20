import { outline } from "../editor/outline";
import type { Surface } from "../editor/surface";
import type { hoverSelection } from "./hover";
import { tracks } from "./tracks";

interface Highlight {
	ui: Surface;
	selection: HTMLElement[];
	hover: ReturnType<typeof hoverSelection>;
}

export function highlight(
	{ ui, selection, hover }: Highlight,
	event: PointerEvent,
) {
	const { layer } = ui;

	if (event.target !== layer) {
		return;
	}

	const node = hover.pick(event.clientX, event.clientY);

	if (!selection.length) {
		outline({
			ui,
			items: node ? tracks.members(ui.host, node) : [],
			isHovered: true,
		});
	} else if (
		node &&
		!selection.some((item) => item.contains(node) || node.contains(item))
	) {
		outline({
			ui,
			items: selection,
			target: tracks.measure(tracks.members(ui.host, node)).box,
		});
	} else {
		outline({ ui, items: selection });
	}
}
