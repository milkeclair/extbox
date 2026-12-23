import { bindPointer } from "@ui/interactions/pointer/bind";
import type { peerFrames } from "@ui/layouts/overlay/peers";
import type { canvas, Layout } from "../../layout/render/canvas";

const minWidth = 88;

export interface Drag {
	x: number;
	width: number;
	direction: number;
	initial: Layout;
	previous?: number;
}

interface Controls {
	view: Pick<ReturnType<typeof canvas>, "apply" | "layout">;
	commit: (layout: Layout) => void;
	gesture: { drag?: Drag; width?: number };
	change: (width: number) => Layout;
	excluded: Set<HTMLElement>;
}

export function bindDrag(
	{
		surface,
		hit,
		close,
		refresh,
	}: Pick<ReturnType<typeof peerFrames>, "hit" | "surface"> & {
		close: () => void;
		refresh: () => void;
	},
	controls: Controls,
) {
	const { view, commit, gesture } = controls;

	return bindPointer(surface, {
		start(event) {
			const { node, edge } = hit(event.target) ?? {};

			if (!node) {
				close();

				return false;
			}

			if (event.shiftKey) {
				toggleExcluded(node, controls);
				refresh();

				return false;
			}

			if (!edge) {
				return false;
			}

			gesture.drag = {
				x: event.clientX,
				width: node.getBoundingClientRect().width,
				direction: edge === "w" ? -1 : 1,
				initial: view.layout,
				previous: gesture.width,
			};

			return true;
		},
		move(event) {
			if (!resize(event.clientX, controls)) {
				return;
			}

			refresh();
		},
		finish(mode) {
			const drag = gesture.drag;
			gesture.drag = undefined;

			if (drag && mode === "cancel") {
				view.apply(drag.initial);
				gesture.width = drag.previous;
			} else {
				commit(view.layout);
			}

			refresh();
		},
	});
}

function toggleExcluded(
	node: HTMLElement,
	{ excluded, gesture, commit, change }: Controls,
) {
	if (excluded.has(node)) {
		excluded.delete(node);
	} else {
		excluded.add(node);
	}

	if (gesture.width) {
		commit(change(gesture.width));
	}
}

function resize(x: number, { gesture, view, change }: Controls) {
	const drag = gesture.drag;

	if (!drag) {
		return;
	}

	const width = Math.max(
		minWidth,
		Math.round(drag.width + (x - drag.x) * drag.direction),
	);

	if (
		width === gesture.width ||
		(x === drag.x && gesture.width === drag.previous)
	) {
		return;
	}

	const before = gesture.width;

	if (!view.apply(change(width))) {
		gesture.width = before;
	}

	return true;
}
