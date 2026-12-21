import type { hoverSelection } from "./features/hover";
import { measureTrack } from "./features/selection/track/measure";
import { trackMembers } from "./features/selection/track/members";
import { outline } from "./ui/components/outline";
import type { Surface } from "./ui/surface";

interface Highlight {
	ui: Surface;
	selection: HTMLElement[];
	hover: ReturnType<typeof hoverSelection>;
}

export function highlight(
	{ ui, selection, hover }: Highlight,
	event: PointerEvent,
) {
	const { layer } = ui.overlay;

	if (event.target !== layer) {
		return;
	}

	const node = hover.pick(event.clientX, event.clientY);

	if (!selection.length) {
		outline({
			ui,
			items: node ? trackMembers(ui.host, node) : [],
			isHovered: true,
		});
	} else if (
		node &&
		!selection.some((item) => item.contains(node) || node.contains(item))
	) {
		outline({
			ui,
			items: selection,
			target: measureTrack(trackMembers(ui.host, node)).box,
		});
	} else {
		outline({ ui, items: selection });
	}
}
