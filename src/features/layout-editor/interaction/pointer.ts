import { outline } from "../editor/outline";
import type { Surface } from "../editor/surface";
import type { canvas, Layout } from "../layout/canvas";
import { choose } from "../selection/choose";
import { hoverSelection } from "../selection/hover";
import { range } from "../selection/range";
import { drag } from "./drag";

interface Controls {
	ui: Surface;
	view: ReturnType<typeof canvas>;
	motion: boolean;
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

function begin(session: Session, event: PointerEvent) {
	const { ui, gesture, selection, view, select, hover } = session;
	const { layer } = ui;
	if (event.button !== 0 || gesture.start) {
		return;
	}
	event.preventDefault();
	layer.focus({ preventScroll: true });
	const edge =
		event.target instanceof HTMLElement ? event.target.dataset.edge : undefined;

	gesture.edge = edge;
	if (!edge) {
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
			return;
		}
		if (choice.range) {
			gesture.edge = "range";
		}
	}
	if (
		gesture.edge !== "range" &&
		selection.some((node) => view.layout.get(node)?.locked)
	) {
		gesture.edge = undefined;
		ui.say("位置を固定中です。調整から解除できます");

		return;
	}
	gesture.start = event;
	layer.setPointerCapture(event.pointerId);
}

function highlight({ ui, selection, hover }: Session, event: PointerEvent) {
	const { layer } = ui;
	if (event.target !== layer) {
		return;
	}
	const node = hover.pick(event.clientX, event.clientY);
	if (!selection.length) {
		outline({ ui, items: node ? [node] : [], isHovered: true });
	} else if (node && !selection.includes(node)) {
		outline({
			ui,
			items: selection,
			isHovered: false,
			target: node.getBoundingClientRect(),
		});
	} else {
		outline({ ui, items: selection });
	}
}

function update(session: Session, event: PointerEvent) {
	const { ui, gesture, selection, view, select, motion } = session;
	const { layer, host } = ui;
	const { start, edge } = gesture;
	if (!start) {
		return highlight(session, event);
	}
	if (
		!gesture.move &&
		Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 5
	) {
		return;
	}
	if (edge === "range") {
		const x = Math.min(start.clientX, event.clientX),
			y = Math.min(start.clientY, event.clientY);
		const right = Math.max(start.clientX, event.clientX),
			bottom = Math.max(start.clientY, event.clientY);
		select(range(host, { x, y, right, bottom }));
		outline({
			ui,
			items: selection,
			isHovered: false,
			target: {
				x,
				y,
				width: right - x,
				height: bottom - y,
			},
		});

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
		motion,
	}).move;
	const preview = gesture.move(event, event.type === "pointerup");
	gesture.result = preview.result;
	outline({ ui, items: selection, isHovered: false, target: preview.target });
	ui.say(preview.label);
}

interface FinishOptions {
	session: Session;
	shouldCancel: boolean;
}

function finish({ session, shouldCancel }: FinishOptions) {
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
	});
	if (layer.hasPointerCapture(start.pointerId)) {
		layer.releasePointerCapture(start.pointerId);
	}
	layer.classList.remove("drag");
	hover.clear();
	if (!shouldCancel && result) {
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
		finish({ session, shouldCancel: false });
	};

	return {
		end: (shouldCancel: boolean) => finish({ session, shouldCancel }),
		get busy() {
			return Boolean(gesture.start);
		},
	};
}
