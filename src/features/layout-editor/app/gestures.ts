import type { canvas, Layout } from "./features/arrangement/canvas";
import type { drag } from "./features/drag";
import { hoverSelection } from "./features/hover";
import { choose } from "./features/selection/choose";
import { outline } from "./ui/components/outline";
import type { Surface } from "./ui/surface";

import { update } from "./update";

interface Controls {
	ui: Surface;
	preview: { hasMotion: boolean; view: ReturnType<typeof canvas> };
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

export interface Session {
	controls: Controls;
	gesture: Gesture;
	hover: ReturnType<typeof hoverSelection>;
}

function selectTarget(session: Session, event: PointerEvent) {
	const {
		gesture,
		hover,
		controls: {
			selection,
			preview: { view },
			select,
			ui,
		},
	} = session;
	const choice = choose({
		host: ui.host,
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
	const {
		gesture,
		controls: {
			ui,
			selection,
			preview: { view },
		},
	} = session;
	const { layer } = ui.overlay;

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

	const locked = selection.some((node) => view.layout.get(node)?.locked);

	if (gesture.edge !== "range" && locked) {
		ui.say("位置を固定中です。調整から解除できます");

		return;
	}

	gesture.start = event;
	layer.setPointerCapture(event.pointerId);
}

function finish(session: Session, mode: "commit" | "cancel") {
	const {
		gesture,
		hover,
		controls: { ui, selection, commit },
	} = session;
	const { layer } = ui.overlay;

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
	const { layer } = controls.ui.overlay;
	const hover = hoverSelection(controls.ui, {
		busy: () => Boolean(gesture.start),
		select: controls.select,
		layout: () => controls.preview.view.layout,
	});
	const session = { controls, gesture, hover };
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
