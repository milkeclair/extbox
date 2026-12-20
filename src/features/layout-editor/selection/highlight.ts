import { outline } from "../editor/outline";
import type { Surface } from "../editor/surface";
import type { hoverSelection } from "./hover";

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
		outline({ ui, items: node ? [node] : [], isHovered: true });
	} else if (
		node &&
		!selection.some((item) => item.contains(node) || node.contains(item))
	) {
		outline({
			ui,
			items: selection,
			target: node.getBoundingClientRect(),
		});
	} else {
		outline({ ui, items: selection });
	}
}
