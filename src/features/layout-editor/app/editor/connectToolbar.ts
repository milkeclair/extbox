import type { changes } from "./editing/changes";
import type { history } from "./editing/history";
import type { pointer } from "./events";
import type { EditorOptions } from "./open";
import { scopeControl } from "./scope";
import { events } from "./shortcuts";
import { similarTool } from "./similar";
import type { Surface } from "./ui/components/surface";
import type { Layers } from "./ui/layers";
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
			similar: similarTool({ editor, commit, signal }, () => tools.render()),
			details: () => ({
				items,
				current: edits.current.get(items[0]) ?? {},
				change: modify,
			}),
		},
		layers: () =>
			readLayers({
				editor,
				selection: session.selection,
				select,
				refresh,
				commit,
			}),
		history: {
			available: () => edits.available,
			undo: () => navigate("undo"),
			redo: () => navigate("redo"),
		},
		session: toolbarSession({
			editor,
			session,
			commit,
			scope,
		}),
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

function readLayers({
	editor,
	selection,
	select,
	refresh,
	commit,
}: Pick<Options, "editor"> &
	Options["display"] &
	Pick<Options["actions"], "commit"> & {
		selection: Pick<Options["session"]["selection"], "source" | "attach">;
	}): Layers {
	const { edits, items, view } = editor;
	const source = selection.source(edits.current);

	return {
		current: edits.current,
		source,
		actions: { select, commit },
		preview: view.preview,
		recovery: {
			entries: source?.pending ?? source?.target.entries ?? [],
			selected: items.length === 1 ? items[0] : undefined,
			attach(index, node) {
				const next = selection.attach(edits.current, { index, node });

				if (!view.apply(next)) {
					throw Error("現在の画面に配置が収まりません");
				}

				edits.commit(next, "switch");
				select([]);
				refresh();
			},
		},
	};
}

function toolbarSession({
	editor,
	session,
	commit,
	scope,
}: Pick<Options["actions"], "commit"> & {
	editor: Pick<Options["editor"], "ui" | "edits">;
	scope: ReturnType<typeof scopeControl>;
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
		scope,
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
