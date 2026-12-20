import type { Layout } from "../layout/canvas";
import type { history } from "../layout/history";
import { properties } from "./properties";
import type { Surface } from "./surface";

interface Options {
	ui: Surface;
	edits: ReturnType<typeof history>;
	items: HTMLElement[];
	toggleGroup: () => void;
	refresh: () => void;
	commit: (next: Layout) => void;
	select: (nodes: HTMLElement[]) => void;
	finish: (cancel: boolean) => void;
	showPresets: (ui: Surface, apply: (layout: Layout) => void) => void;
}

export function toolbar(options: Options) {
	const {
		ui,
		edits,
		items,
		toggleGroup,
		refresh,
		commit,
		select,
		finish,
		showPresets,
	} = options;
	const { button, panel } = ui;
	const undo = button("戻す", () => {
		edits.undo();
		refresh();
	});
	const redo = button("やり直す", () => {
		edits.redo();
		refresh();
	});
	const group = button("まとめる", toggleGroup);
	const adjust = button("調整", () => {
		const visible = adjust.ariaPressed !== "true";
		closePanel();
		if (visible) {
			adjust.ariaPressed = "true";
			panel.hidden = false;
			details();
		}
	});
	button("プリセット", () => {
		closePanel();
		panel.hidden = false;
		showPresets(ui, commit);
	});
	button("初期配置", () => {
		closePanel();
		commit(new Map());
		select([]);
	});
	button("キャンセル", () => finish(true));
	button("完了", () => finish(false));

	function closePanel() {
		panel.hidden = true;
		adjust.ariaPressed = "false";
		panel.replaceChildren();
	}

	function details() {
		if (adjust.ariaPressed === "true") {
			properties({ ui, items, layout: edits.current, commit });
		}
	}

	return { undo, redo, group, details, closePanel };
}
