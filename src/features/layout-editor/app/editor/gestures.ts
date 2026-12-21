import type { canvas, Layout } from "../features/arrangement/canvas";
import type { drag } from "../features/drag";
import { hoverSelection } from "../features/hover";
import { choose } from "../features/selection/choose";
import { scroll } from "../features/selection/element/scroll";
import { bindPointer } from "../input/pointer";
import { bindWheel } from "../input/wheel";
import { outline } from "../ui/components/outline";
import type { Surface } from "../ui/surface";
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
	gesture.edge =
		event.target instanceof HTMLElement ? event.target.dataset.edge : undefined;

	if (!gesture.edge && !selectTarget(session, event)) {
		return false;
	}

	const locked = selection.some((node) => view.layout.get(node)?.locked);

	if (gesture.edge !== "range" && locked) {
		ui.say("位置を固定中です。調整から解除できます");

		return false;
	}

	gesture.start = event;

	return true;
}

function finish(session: Session, mode: "commit" | "cancel") {
	const {
		gesture,
		hover,
		controls: { ui, selection, commit },
	} = session;
	const { layer } = ui.overlay;

	const { result } = gesture;
	session.gesture = {};

	layer.classList.remove("drag");

	if (result || mode === "cancel") {
		hover.clear();
	}

	if (mode === "commit" && result) {
		commit(result);
	}

	outline({ ui, items: selection });
}

export function pointer(controls: Controls) {
	const { ui, select, preview } = controls;
	const { layer } = ui.overlay;
	const hover = hoverSelection(ui.host, () => preview.view.layout);
	const session: Session = { controls, gesture: {}, hover };
	const input = bindPointer(layer, {
		start: (event) => begin(session, event),
		move: (event) => update(session, event),
		finish: (mode) => finish(session, mode),
	});

	bindWheel(layer, {
		scroll: (event) => scroll(event, ui.host),
		step: (event) => {
			if (input.busy) {
				return;
			}

			const next = hover.step(event);

			if (next) {
				select(next.items);
				ui.say(next.label);
			}
		},
	});

	return input;
}
