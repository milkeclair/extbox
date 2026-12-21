import { bookmarkIcon } from "@ui/components/icons/bookmark";
import { checkIcon } from "@ui/components/icons/check";
import { closeIcon } from "@ui/components/icons/close";
import { columnsIcon } from "@ui/components/icons/columns";
import { groupIcon } from "@ui/components/icons/group";
import { moveIcon } from "@ui/components/icons/move";
import { redoIcon } from "@ui/components/icons/redo";
import { resetIcon } from "@ui/components/icons/reset";
import { rowsIcon } from "@ui/components/icons/rows";
import { slidersIcon } from "@ui/components/icons/sliders";
import { undoIcon } from "@ui/components/icons/undo";
import { divider } from "@ui/layouts/toolbar/divider";
import { type Properties, properties } from "./components/properties";
import type { Surface } from "./surface";

interface Options {
	ui: Surface;
	selection: {
		select: (nodes: HTMLElement[]) => void;
		toggleGroup: () => void;
		details: () => Omit<Properties, "ui">;
	};
	history: { undo: () => void; redo: () => void };
	session: {
		finish: (shouldCancel: boolean) => void;
		reset: () => void;
		save: () => Promise<void>;
		showPresets: () => void;
	};
}
export function toolbar({ ui, selection, history, session }: Options) {
	const { select, toggleGroup } = selection;

	const { showPresets, finish } = session;
	const { button, panel } = ui;
	const { undo, redo } = historyButtons(button, history);
	selectionMode(ui, select);
	const group = button({
		icon: groupIcon,
		label: "まとめる",
		action: toggleGroup,
	});
	const adjust = button({
		icon: slidersIcon,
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
		icon: bookmarkIcon,
		label: "プリセット",
		action: () => {
			closePanel();
			panel.hidden = false;
			showPresets();
		},
	});
	divider(
		button({
			icon: resetIcon,
			label: "初期配置",
			action: () => {
				closePanel();
				session.reset();
				select([]);
			},
		}),
	);
	button({ icon: closeIcon, label: "キャンセル", action: () => finish(true) });
	button({
		icon: checkIcon,
		label: "完了",
		action: () => void complete(ui, session),
	});

	function closePanel() {
		panel.hidden = true;
		adjust.ariaPressed = "false";
		panel.replaceChildren();
	}

	function details() {
		if (adjust.ariaPressed === "true") {
			properties({ ui, ...selection.details() });
		}
	}

	return { undo, redo, group, details, closePanel };
}

function selectionMode(
	ui: Pick<Surface, "button" | "host">,
	select: Options["selection"]["select"],
) {
	const column = ui.button({
		icon: columnsIcon,
		label: "列ごと",
		action: () => choose("column"),
	});
	const row = ui.button({
		icon: rowsIcon,
		label: "行ごと",
		action: () => choose("row"),
	});
	const free = ui.button({
		icon: moveIcon,
		label: "自由配置",
		action: () => {
			const enabled = free.ariaPressed !== "true";
			free.ariaPressed = String(enabled);
			ui.host.dataset.free = String(enabled);
		},
	});
	free.ariaPressed = "false";
	column.title = column.ariaLabel = "列ごと選択";
	row.title = row.ariaLabel = "行ごと選択";
	column.ariaPressed = "false";
	row.ariaPressed = "false";

	function choose(axis: "column" | "row") {
		const mode = ui.host.dataset.axis === axis ? "block" : axis;
		ui.host.dataset.axis = mode;
		column.ariaPressed = String(mode === "column");
		row.ariaPressed = String(mode === "row");
		select([]);
	}
}

async function complete(
	ui: Pick<Surface, "host" | "say">,
	{ save, finish }: Pick<Options["session"], "save" | "finish">,
) {
	try {
		await save();

		if (ui.host.isConnected) {
			finish(false);
		}
	} catch (error) {
		ui.say(error instanceof Error ? error.message : "配置を保存できません");
	}
}

function historyButtons(
	button: Surface["button"],
	history: Options["history"],
) {
	const undo = button({ icon: undoIcon, label: "戻す", action: history.undo });
	const redo = button({
		icon: redoIcon,
		label: "やり直す",
		action: history.redo,
	});

	divider(redo);

	return { undo, redo };
}
