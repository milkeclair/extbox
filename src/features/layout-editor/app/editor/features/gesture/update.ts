import { drag } from "../../../layout/drag";
import type { hoverSelection } from "../../../layout/hover";
import { range } from "../../../layout/selection/range";
import { measureTrack } from "../../../layout/selection/track/measure";
import { trackMembers } from "../../../layout/selection/track/members";
import { outline } from "../../ui/components/outline";
import type { Surface } from "../../ui/surface";
import type { Session } from "./begin";

const dragThreshold = 5;

export function update(session: Session, event: PointerEvent) {
	const {
		gesture,
		controls: {
			ui,
			selection,
			preview: { view, hasMotion },
			select,
		},
	} = session;
	const { start, edge } = gesture;

	if (!start) {
		return highlight({ ui, selection, hover: session.hover }, event);
	}

	if (
		!gesture.move &&
		Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) <
			dragThreshold
	) {
		return;
	}

	if (edge === "range") {
		drawRange({ ui, selection, select, start, event });

		return;
	}

	if (!selection.length) {
		return;
	}

	ui.overlay.layer.classList.add("drag");
	gesture.move ??= drag({
		items: [...selection],
		start,
		edge,
		view,
		host: ui.host,
	}).move;
	const preview = gesture.move(event);
	gesture.result = preview.result;

	if (view.layout !== preview.result) {
		view.apply(preview.result, { shouldAnimate: !edge && hasMotion });
	}

	outline({ ui, items: selection, ...preview });
}

interface SelectionRange {
	ui: Surface;
	selection: HTMLElement[];
	select: (items: HTMLElement[]) => void;
	start: PointerEvent;
	event: PointerEvent;
}

function drawRange({ ui, selection, select, start, event }: SelectionRange) {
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

interface Highlight {
	ui: Surface;
	selection: HTMLElement[];
	hover: ReturnType<typeof hoverSelection>;
}

function highlight({ ui, selection, hover }: Highlight, event: PointerEvent) {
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
