import { bindPointer } from "@ui/interactions/pointer/bind";
import { scroll } from "@web/scroll/forward";
import { bindScroll } from "@web/scroll/listen";
import type { Layout } from "../layout/canvas";
import { begin, type Gesture } from "./features/gesture/begin";
import { finish } from "./features/gesture/finish";
import { update } from "./features/gesture/update";
import { bindWheel } from "./input/wheel";
import type { EditorOptions } from "./open";
import { outline } from "./ui/components/outline";
import { type Scope, trackMode } from "./ui/mode";
import type { Surface } from "./ui/surface";

interface Controls {
	ui: Surface;
	options: EditorOptions;
	items: HTMLElement[];
	actions: {
		select: (items: HTMLElement[]) => void;
		commit: (layout: Layout) => void;
		refresh: () => void;
	};
	signal: AbortSignal;
}

interface Handlers<K extends keyof Hover = keyof Hover> {
	controls: Controls;
	host: Scope;
	hover: Pick<Hover, K>;
	active: { gesture: Gesture; last?: PointerEvent };
}
type Hover = ReturnType<EditorOptions["selection"]["hoverSelection"]>;
function press(
	{ controls, host, hover, active }: Handlers<"pick" | "guides">,
	event: PointerEvent,
) {
	const { ui, options, items, actions } = controls;
	const { view, selection } = options;
	options.callbacks.interrupt();
	const edge =
		event.target instanceof HTMLElement ? event.target.dataset.edge : undefined;
	const choice = edge
		? { items: undefined }
		: selection.choose({
				host,
				event,
				selection: items,
				layout: view.layout,
				node: hover.pick(event.clientX, event.clientY),
			});

	if (choice.items) {
		actions.select(choice.items);
	}

	const locked = items.some((item) => view.layout.get(item)?.locked);
	active.gesture = begin({
		start: event,
		edge,
		items: [...items],
		choice,
		locked,
	});

	if (locked && !choice.toggle && !choice.range) {
		ui.say("位置を固定中です。調整から解除できます");
	}

	const gesture = active.gesture;

	if (gesture.kind === "pending" && gesture.intent.kind === "move") {
		ui.overlay.guides.list(hover.guides.list(items));
	}

	active.last = event;

	return active.gesture.kind !== "idle";
}

function move(handlers: Handlers, event: PointerEvent) {
	const { controls, active, host, hover } = handlers;
	const { ui, options, items, actions } = controls;
	const previous = active.gesture;

	if (previous.kind === "idle") {
		if (event.target === ui.overlay.layer) {
			outline({ ui, ...hover.highlight(items, event) });
		}

		return;
	}

	active.last = event;

	const gesture = update(previous, {
		point: event,
		create: (edge) =>
			options.placement.drag({
				start: previous.start,
				items: previous.items,
				edge,
				display: {
					view: options.view,
					hasMotion: options.placement.hasMotion,
					resolve: hover.guides.resolve,
					wake: () => move(handlers, active.last ?? event),
				},
				host,
			}),
	});
	active.gesture = gesture;

	if (gesture.kind === "range") {
		actions.select(options.selection.range(host, gesture.box));

		return outline({ ui, items, target: gesture.box });
	}

	if (gesture.kind !== "move" && gesture.kind !== "resize") {
		return;
	}

	const preview = gesture.operation.move(event);
	gesture.result = preview.result;
	ui.overlay.guides.show(preview.guide, {
		event,
		waiting: !!preview.guide && !preview.target,
	});
	outline({ ui, items, label: preview.label });
}

function end(
	{ controls: { ui, actions, items }, active, hover }: Handlers<"clear">,
	mode: "commit" | "cancel",
) {
	const { gesture } = active;
	active.gesture = { kind: "idle" };
	ui.overlay.guides.clear();

	if (gesture.kind !== "pending" || mode === "cancel") {
		hover.clear();
	}

	finish(gesture, { ...actions, cancel: mode === "cancel" });

	if (mode === "cancel") {
		actions.refresh();
	} else {
		outline({ ui, items });
	}
}

export function pointer(controls: Controls) {
	const { ui, options, items, actions, signal } = controls;
	const { view, selection } = options;
	const { layer } = ui.overlay;
	const host = trackMode(ui.host);
	const hover = selection.hoverSelection(host, () => view.layout);

	const active: Handlers["active"] = { gesture: { kind: "idle" } };

	const handlers = { controls, host, hover, active };

	const input = bindPointer(layer, {
		start: (event) => press(handlers, event),
		move: (event) => move(handlers, event),
		finish: (mode) => end(handlers, mode),
	});
	bindWheel(layer, {
		scroll: (event) => scroll(event, ui.host),
		step: (event) => {
			if (input.busy) {
				return;
			}

			const next = hover.step(event);

			if (next) {
				actions.select(next.items);
				ui.say(next.label);
			}
		},
	});
	bindScroll(signal, () => {
		const { gesture, last } = active;

		if (gesture.kind === "move" && last) {
			gesture.operation.invalidate("scroll");
			ui.overlay.guides.list(hover.guides.list(items));
			move(handlers, last);
		} else if (gesture.kind === "pending" && gesture.intent.kind === "move") {
			ui.overlay.guides.list(hover.guides.list(items));
		} else if (!input.busy) {
			outline({ ui, items });
		}
	});

	return input;
}
