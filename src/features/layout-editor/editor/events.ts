import type { pointer } from "../interaction/pointer";
import type { Patch } from "../layout/canvas";
import { outline } from "./outline";
import type { Surface } from "./surface";
import type { toolbar } from "./toolbar";

interface Events {
	ui: Surface;
	items: HTMLElement[];
	controls: ReturnType<typeof pointer>;
	tools: ReturnType<typeof toolbar>;
	signal: AbortSignal;
	cancelDrag: () => boolean;
	select: (nodes: HTMLElement[]) => void;
	finish: (shouldCancel: boolean) => void;
	modify: (patch: Patch) => void;
	toggleGroup: () => void;
}

function dismiss({ ui, items, tools, cancelDrag, select, finish }: Events) {
	const { panel, layer } = ui;

	if (cancelDrag()) {
		return;
	}

	if (!panel.hidden) {
		tools.closePanel();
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
	{ tools: { undo, redo }, toggleGroup, modify }: Events,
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
			dismiss(options);

			return;
		}

		if (controls.busy || event.composedPath()[0] instanceof HTMLInputElement) {
			return;
		}

		shortcut(event, options);
	});
}

export function events(options: Events) {
	const { ui, items, controls, cancelDrag, modify, signal } = options;
	const { layer } = ui;
	keyboard(options);
	layer.onlostpointercapture = cancelDrag;
	layer.onpointercancel = cancelDrag;
	layer.ondblclick = (event) => {
		if (event.target instanceof HTMLElement && event.target.dataset.edge) {
			modify({ width: undefined, height: undefined });
		}
	};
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
