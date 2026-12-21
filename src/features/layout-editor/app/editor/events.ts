import type { Patch } from "../features/arrangement/canvas";
import { bindKeyboard } from "../input/keyboard";
import { outline } from "../ui/components/outline";
import type { Surface } from "../ui/surface";
import type { pointer } from "./gestures";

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

export function events(options: Events) {
	const {
		ui,
		controls,
		signal,
		escape: { items, cancelDrag },
	} = options;
	const { layer } = ui.overlay;
	const { shortcuts } = options;
	bindKeyboard(ui.host, {
		busy: () => controls.busy,
		escape: () => dismiss(ui, options.escape),
		history: (direction) => shortcuts[direction].click(),
		group: shortcuts.toggleGroup,
		hide: () => shortcuts.modify({ hidden: true }),
	});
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
