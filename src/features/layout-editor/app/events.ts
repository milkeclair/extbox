import type { Patch } from "./features/arrangement/canvas";
import type { pointer } from "./gestures";
import { outline } from "./ui/components/outline";
import type { Surface } from "./ui/surface";

interface EscapeActions {
	items: HTMLElement[];
	cancelDrag: () => boolean;
	closePanel: () => void;
	select: (nodes: HTMLElement[]) => void;
	finish: (shouldCancel: boolean) => void;
}

interface Shortcuts {
	undo: HTMLButtonElement;
	redo: HTMLButtonElement;
	modify: (patch: Pick<Patch, "hidden">) => void;
	toggleGroup: () => void;
}

interface Events {
	ui: Surface;
	controls: ReturnType<typeof pointer>;
	signal: AbortSignal;
	escape: EscapeActions;
	shortcuts: Shortcuts;
}

function dismiss(
	ui: Pick<Surface, "panel" | "overlay">,
	{ items, closePanel, cancelDrag, select, finish }: EscapeActions,
) {
	const {
		panel,
		overlay: { layer },
	} = ui;

	if (cancelDrag()) {
		return;
	}

	if (!panel.hidden) {
		closePanel();
		layer.focus();

		return;
	}

	if (items.length) {
		select([]);
	} else {
		finish(true);
	}
}

function shortcut(
	event: KeyboardEvent,
	{ undo, redo, toggleGroup, modify }: Shortcuts,
) {
	const key = event.key.toLowerCase();

	if (event.ctrlKey || event.metaKey) {
		if (key === "z") {
			event.preventDefault();
			(event.shiftKey ? redo : undo).click();
		}

		if (key === "g") {
			event.preventDefault();
			toggleGroup();
		}
	} else if (key === "delete" || key === "backspace") {
		event.preventDefault();
		modify({ hidden: true });
	}
}

function keyboard(options: Events) {
	const { ui, controls } = options;
	ui.host.addEventListener("keydown", (event) => {
		event.stopPropagation();

		if (event.key === "Escape") {
			event.preventDefault();
			dismiss(ui, options.escape);

			return;
		}

		if (controls.busy || event.composedPath()[0] instanceof HTMLInputElement) {
			return;
		}

		shortcut(event, options.shortcuts);
	});
}

export function events(options: Events) {
	const {
		ui,
		controls,
		signal,
		escape: { items, cancelDrag },
	} = options;
	const { layer } = ui.overlay;
	keyboard(options);
	layer.onlostpointercapture = cancelDrag;
	layer.onpointercancel = cancelDrag;
	window.addEventListener("blur", cancelDrag, { signal });
	window.addEventListener(
		"resize",
		() => {
			cancelDrag();
			outline({ ui, items });
		},
		{ signal },
	);
	window.addEventListener(
		"scroll",
		() => {
			if (!controls.busy) {
				outline({ ui, items });
			}
		},
		{ signal, capture: true },
	);
}
