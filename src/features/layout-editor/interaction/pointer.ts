import { outline } from "../editor/outline";
import type { Surface } from "../editor/surface";
import type { canvas, Layout } from "../layout/canvas";
import { choose } from "../selection/choose";
import { drawRange } from "../selection/drawRange";
import { highlight } from "../selection/highlight";
import { hoverSelection } from "../selection/hover";
import { drag } from "./drag";
import { restriction } from "./restriction";

const dragThreshold = 5;

interface Controls {
	ui: Surface;
	view: ReturnType<typeof canvas>;
	selection: HTMLElement[];
	select: (items: HTMLElement[]) => void;
	commit: (layout: Layout) => void;
}

interface Gesture {
	start?: PointerEvent;
	move?: ReturnType<typeof drag>["move"];
	result?: Layout;
	edge?: string;
	frame?: number;
}

type Session = Controls & {
	gesture: Gesture;
	hover: ReturnType<typeof hoverSelection>;
};

function selectTarget(session: Session, event: PointerEvent) {
	const { gesture, selection, view, select, hover } = session;
	const choice = choose({
		event,
		selection,
		layout: view.layout,
		node: hover.pick(event.clientX, event.clientY),
	});

	if (choice.items) {
		select(choice.items);
	}

	if (choice.toggle) {
		return false;
	}

	if (choice.range) {
		gesture.edge = "range";
	}

	return true;
}

function begin(session: Session, event: PointerEvent) {
	const { ui, gesture, selection, view } = session;
	const { layer } = ui;

	if (event.button !== 0 || gesture.start) {
		return;
	}

	event.preventDefault();
	layer.focus({ preventScroll: true });
	gesture.edge =
		event.target instanceof HTMLElement ? event.target.dataset.edge : undefined;

	if (!gesture.edge && !selectTarget(session, event)) {
		return;
	}

	const message = selection
		.map((node) => restriction(view.layout.get(node), selection.length))
		.find(Boolean);

	if (gesture.edge !== "range" && message) {
		ui.say(message);

		return;
	}

	gesture.start = event;
	layer.setPointerCapture(event.pointerId);
}

function update(session: Session, event: PointerEvent) {
	const { ui, gesture, selection, view, select } = session;
	const { layer, host } = ui;
	const { start, edge } = gesture;

	if (!start) {
		return highlight(session, event);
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

	layer.classList.add("drag");
	gesture.move ??= drag({
		items: [...selection],
		start,
		edge,
		view,
		host,
	}).move;
	const preview = gesture.move(event, event.type === "pointerup");
	gesture.result = preview.result;
	outline({ ui, items: selection, target: preview.target });
	ui.say(preview.label);
}

function finish(session: Session, mode: "commit" | "cancel") {
	const { gesture, ui, selection, hover, commit } = session;
	const { layer } = ui;

	if (gesture.frame) {
		cancelAnimationFrame(gesture.frame);
	}

	const { start, result } = gesture;

	if (!start) {
		return false;
	}

	Object.assign(gesture, {
		start: undefined,
		move: undefined,
		result: undefined,
		edge: undefined,
		frame: undefined,
	});

	if (layer.hasPointerCapture(start.pointerId)) {
		layer.releasePointerCapture(start.pointerId);
	}

	layer.classList.remove("drag");

	if (result || mode === "cancel") {
		hover.clear();
	}

	if (mode === "commit" && result) {
		commit(result);
	}

	outline({ ui, items: selection });

	return true;
}

export function pointer(controls: Controls) {
	const gesture: Gesture = {};
	const { layer } = controls.ui;
	const hover = hoverSelection(controls.ui, () => Boolean(gesture.start));
	const session = { ...controls, gesture, hover };
	layer.onpointerdown = (event) => begin(session, event);
	layer.onpointermove = (event) => {
		if (gesture.frame) {
			cancelAnimationFrame(gesture.frame);
		}

		gesture.frame = requestAnimationFrame(() => update(session, event));
	};
	layer.onpointerup = (event) => {
		if (event.pointerId !== gesture.start?.pointerId) {
			return;
		}

		update(session, event);
		finish(session, "commit");
	};

	return {
		end: (shouldCancel: boolean) =>
			finish(session, shouldCancel ? "cancel" : "commit"),
		get busy() {
			return Boolean(gesture.start);
		},
	};
}
