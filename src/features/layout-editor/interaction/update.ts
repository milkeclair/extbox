import { outline } from "../editor/outline";
import { drawRange } from "../selection/drawRange";
import { highlight } from "../selection/highlight";
import { drag } from "./drag";
import type { Session } from "./pointer";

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
