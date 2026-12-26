import type { changes } from "./editing/changes";
import type { history } from "./editing/history";
import type { pointer } from "./events";
import type { EditorOptions } from "./open";
import { scopeControl } from "./scope";
import { events } from "./shortcuts";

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

	interruptOnInput(ui.host, { interrupt: session.interrupt, signal });

	function navigate(direction: "undo" | "redo") {
		edits[direction]();
		refresh();
	}

	const scope = scopeControl({ editor, session, refresh });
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
			source: session.selection.source(edits.current),
			select,
			commit,
			preview: editor.view.preview,
		}),
		history: { undo: () => navigate("undo"), redo: () => navigate("redo") },
		session: toolbarSession({
			editor,
			session,
			commit,
			showPresets: scope.showPresets,
		}),
	});
	scope.bind(tools);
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

	return {
		...tools,
		details: () => {
			scope.update();
			tools.details();
		},
	};
}

function toolbarSession({
	editor,
	session,
	commit,
	showPresets,
}: Pick<Options["actions"], "commit"> & {
	editor: Pick<Options["editor"], "ui" | "edits">;
	showPresets: () => void;
	session: Pick<Options["session"], "finish" | "save" | "selection">;
}) {
	const { ui, edits } = editor;

	return {
		finish: session.finish,
		reset: () => commit(new Map(session.selection.source(edits.current)?.base)),
		save: async () => {
			ui.host.inert = true;
			try {
				await session.save?.(edits.current);
			} finally {
				ui.host.inert = false;
			}
		},
		showPresets,
	};
}

function interruptOnInput(
	host: HTMLElement,
	{ interrupt, signal }: { interrupt: () => void; signal: AbortSignal },
) {
	for (const name of ["click", "keydown"]) {
		host.addEventListener(name, interrupt, {
			capture: true,
			signal,
		});
	}
}
