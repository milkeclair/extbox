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
	showPresets: (ui: Surface, apply: (layout: Layout) => void) => void;
}

export function toolbar(options: Options) {
	const { ui, edits, items, toggleGroup, commit, select, finish, showPresets } =
		options;
	const { button, panel } = ui;
	const { undo, redo } = historyButtons(options);

	columnMode(options);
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
	button({ label: "完了", action: () => finish(false) });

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

function columnMode({ ui, select }: Options) {
	const toggle = ui.button({
		label: "列ごと",
		action: () => {
			const enabled = toggle.ariaPressed !== "true";
			toggle.ariaPressed = String(enabled);
			ui.host.toggleAttribute("data-columns", enabled);
			select([]);
			ui.say(
				enabled
					? "列全体を選択します。もう一度押すとブロック単位に戻ります"
					: "列の中のブロックを選択します",
			);
		},
	});
	toggle.ariaLabel = "列ごと選択";
	toggle.ariaPressed = "false";
}
