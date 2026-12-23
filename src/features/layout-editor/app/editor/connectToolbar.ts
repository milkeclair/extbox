import type { Patch } from "../layout/render/canvas";
import type { changes } from "./editing/changes";
import type { history } from "./editing/history";
import type { pointer } from "./events";
import { bindKeyboard } from "./input/keyboard";
import type { EditorOptions } from "./open";
import { outline } from "./ui/components/outline";
import type { Surface } from "./ui/components/surface";
import { toolbar } from "./ui/toolbar";

interface Options {
	input: { controls: ReturnType<typeof pointer>; signal: AbortSignal };
	editor: {
		ui: Surface;
		view: EditorOptions["view"];
		items: HTMLElement[];
		edits: ReturnType<typeof history<HTMLElement>>;
	};
	actions: ReturnType<typeof changes>;
	display: { select: (nodes: HTMLElement[]) => void; refresh: () => void };
	session: EditorOptions["callbacks"] & {
		finish: (shouldCancel: boolean) => void;
		cancelDrag: () => boolean;
	};
}

export function connectToolbar({
	input: { controls, signal },
	editor,
	actions: { commit, modify, toggleGroup },
	display: { select, refresh },
	session,
}: Options) {
	const { ui, items, edits } = editor;

	for (const name of ["click", "keydown"]) {
		ui.host.addEventListener(name, session.interrupt, {
			capture: true,
			signal,
		});
	}

	function navigate(direction: "undo" | "redo") {
		edits[direction]();
		refresh();
	}

	const tools = toolbar({
		ui,
		selection: {
			select,
			toggleGroup,
			details: () => ({
				items,
				current: edits.current.get(items[0]) ?? {},
				change: modify,
			}),
		},
		layers: () => ({
			current: edits.current,
			select,
			commit,
			preview: editor.view.preview,
		}),
		history: { undo: () => navigate("undo"), redo: () => navigate("redo") },
		session: toolbarSession({ editor, session, commit }),
	});
	signal.addEventListener("abort", tools.closePanel);
	events({
		ui,
		controls,
		signal,
		escape: {
			items,
			cancelDrag: session.cancelDrag,
			closePanel: tools.closePanel,
			select,
			finish: session.finish,
		},
		shortcuts: { navigate, modify, toggleGroup },
	});

	return tools;
}
interface EscapeActions {
	items: HTMLElement[];
	cancelDrag: () => boolean;
	closePanel: () => void;
	select: (nodes: HTMLElement[]) => void;
	finish: (shouldCancel: boolean) => void;
}

interface Shortcuts {
	navigate: (direction: "undo" | "redo") => void;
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

function events(options: Events) {
	const {
		ui,
		controls,
		signal,
		escape: { items, cancelDrag },
	} = options;
	const { layer } = ui.overlay;
	const { shortcuts } = options;
	bindKeyboard(ui.panel.getRootNode(), {
		busy: () => controls.busy,
		escape: () => dismiss(ui, options.escape),
		history: shortcuts.navigate,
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
}

function toolbarSession({
	editor,
	session,
	commit,
}: Pick<Options["actions"], "commit"> & {
	editor: Pick<Options["editor"], "ui" | "edits" | "view">;
	session: Pick<Options["session"], "finish" | "save" | "showPresets">;
}) {
	const { ui, edits } = editor;

	return {
		finish: session.finish,
		reset: () => commit(new Map()),
		save: async () => {
			ui.host.inert = true;
			try {
				await session.save?.(edits.current);
			} finally {
				ui.host.inert = false;
			}
		},
		showPresets: () =>
			session.showPresets(ui, (layout) => {
				if (!editor.view.apply(layout)) {
					return false;
				}

				commit(layout);

				return true;
			}),
	};
}
