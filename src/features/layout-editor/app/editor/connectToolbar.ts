import type { changes } from "../features/editing/changes";
import type { history } from "../features/editing/history";
import type { Surface } from "../ui/surface";
import { toolbar } from "../ui/toolbar";
import type { EditorOptions } from "./open";

interface Options {
	editor: {
		ui: Surface;
		items: HTMLElement[];
		edits: ReturnType<typeof history>;
	};
	actions: ReturnType<typeof changes>;
	select: (nodes: HTMLElement[]) => void;
	refresh: () => void;
	session: Pick<EditorOptions, "save" | "showPresets"> & {
		finish: (shouldCancel: boolean) => void;
	};
}

export function connectToolbar({
	editor,
	actions,
	select,
	refresh,
	session,
}: Options) {
	const { ui, items, edits } = editor;
	const { commit, modify, toggleGroup } = actions;

	function navigate(direction: "undo" | "redo") {
		edits[direction]();
		refresh();
	}

	return toolbar({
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
		history: { undo: () => navigate("undo"), redo: () => navigate("redo") },
		session: {
			finish: session.finish,
			reset: () => commit(new Map()),
			save: async () => {
				await session.save?.(edits.current);
			},
			showPresets: () => session.showPresets(ui, commit),
		},
	});
}
