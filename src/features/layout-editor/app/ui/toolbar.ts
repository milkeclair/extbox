import type { Layout } from "../features/arrangement/canvas";
import type { history } from "../features/history";
import { properties } from "./components/properties";
import type { Surface } from "./surface";

interface Options {
	ui: Surface;
	selection: {
		items: HTMLElement[];
		select: (nodes: HTMLElement[]) => void;
		toggleGroup: () => void;
	};
	history: {
		edits: ReturnType<typeof history>;
		refresh: () => void;
		commit: (next: Layout) => void;
	};
	session: {
		finish: (shouldCancel: boolean) => void;
		save?: (layout: Layout) => Promise<void>;
		showPresets: (ui: Surface, apply: (layout: Layout) => void) => void;
	};
}

export function toolbar({ ui, selection, history, session }: Options) {
	const { items, select, toggleGroup } = selection;
	const { edits, commit } = history;
	const { showPresets, finish } = session;
	const { button, panel } = ui;
	const { undo, redo } = historyButtons(button, history);

	selectionMode(ui, select);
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
	button({
		label: "完了",
		action: () =>
			void complete({ save: session.save, finish, ui, layout: edits.current }),
	});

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

function historyButtons(
	button: Surface["button"],
	{
		edits,
		refresh,
	}: {
		edits: Pick<ReturnType<typeof history>, "undo" | "redo">;
		refresh: () => void;
	},
) {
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

function selectionMode(
	ui: Pick<Surface, "button" | "host" | "say">,
	select: Options["selection"]["select"],
) {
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

interface Completion {
	save: Options["session"]["save"];
	finish: Options["session"]["finish"];
	ui: Pick<Surface, "host" | "say">;
	layout: Layout;
}

async function complete({ save, layout, finish, ui }: Completion) {
	try {
		if (save) {
			await save(layout);
		}

		if (ui.host.isConnected) {
			finish(false);
		}
	} catch (error) {
		ui.say(error instanceof Error ? error.message : "配置を保存できません");
	}
}
