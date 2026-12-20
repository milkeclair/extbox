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
	finish: (shouldCancel: boolean) => void;
	save?: (layout: Layout) => Promise<void>;
	showPresets: (ui: Surface, apply: (layout: Layout) => void) => void;
}

export function toolbar(options: Options) {
	const { ui, edits, items, toggleGroup, commit, select, finish, showPresets } =
		options;
	const { button, panel } = ui;
	const { undo, redo } = historyButtons(options);

	selectionMode(options);
	const group = button({ label: "まとめる", action: toggleGroup });
	const adjust = button({
		label: "調整",
		action: () => {
			const visible = adjust.ariaPressed !== "true";
			closePanel();

			if (visible) {
				adjust.ariaPressed = "true";
				panel.hidden = false;
				details();
			}
		},
	});
	button({
		label: "プリセット",
		action: () => {
			closePanel();
			panel.hidden = false;
			showPresets(ui, commit);
		},
	});
	button({
		label: "初期配置",
		action: () => {
			closePanel();
			commit(new Map());
			select([]);
		},
	});
	button({ label: "キャンセル", action: () => finish(true) });
	button({ label: "完了", action: () => void complete(options) });

	function closePanel() {
		panel.hidden = true;
		adjust.ariaPressed = "false";
		panel.replaceChildren();
	}

	function details() {
		if (adjust.ariaPressed === "true") {
			properties({
				ui,
				items,
				layout: edits.current,
				commit,
			});
		}
	}

	return { undo, redo, group, details, closePanel };
}

function historyButtons({ ui: { button }, edits, refresh }: Options) {
	const undo = button({
		label: "戻す",
		action: () => {
			edits.undo();
			refresh();
		},
	});
	const redo = button({
		label: "やり直す",
		action: () => {
			edits.redo();
			refresh();
		},
	});

	return { undo, redo };
}

function selectionMode({ ui, select }: Options) {
	const column = ui.button({ label: "列ごと", action: () => choose("column") });
	const row = ui.button({ label: "行ごと", action: () => choose("row") });
	column.ariaLabel = "列ごと選択";
	row.ariaLabel = "行ごと選択";
	column.ariaPressed = "false";
	row.ariaPressed = "false";

	function choose(axis: "column" | "row") {
		const mode = ui.host.dataset.axis === axis ? "block" : axis;
		ui.host.dataset.axis = mode;
		column.ariaPressed = String(mode === "column");
		row.ariaPressed = String(mode === "row");
		select([]);
		ui.say(
			{
				block: "ブロック単位で選択します",
				column: "列全体を左右に移動します",
				row: "行全体を上下に移動します",
			}[mode],
		);
	}
}

async function complete({ save, edits, finish, ui }: Options) {
	try {
		if (save) {
			await save(edits.current);
		}

		if (ui.host.isConnected) {
			finish(false);
		}
	} catch (error) {
		ui.say(error instanceof Error ? error.message : "配置を保存できません");
	}
}
