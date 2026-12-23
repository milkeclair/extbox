import { checkIcon } from "@ui/components/icons/check";
import { closeIcon } from "@ui/components/icons/close";
import { columnsIcon } from "@ui/components/icons/columns";
import { groupIcon } from "@ui/components/icons/group";
import { moveIcon } from "@ui/components/icons/move";
import { redoIcon } from "@ui/components/icons/redo";
import { resetIcon } from "@ui/components/icons/reset";
import { rowsIcon } from "@ui/components/icons/rows";
import { undoIcon } from "@ui/components/icons/undo";
import { divider } from "@ui/layouts/toolbar/divider";
import type { Properties } from "./components/properties";
import type { Surface } from "./components/surface";
import type { Layers } from "./layers";
import { panels } from "./panels";

interface Options {
	ui: Surface;
	selection: {
		select: (nodes: HTMLElement[]) => void;
		toggleGroup: () => void;
		details: () => Omit<Properties, "ui">;
	};
	layers: () => Layers;
	history: { undo: () => void; redo: () => void };
	session: {
		finish: (shouldCancel: boolean) => void;
		reset: () => void;
		save: () => Promise<void>;
		showPresets: () => void;
	};
}
export function toolbar({
	ui,
	selection,
	history,
	session,
	layers: readLayers,
}: Options) {
	const { select, toggleGroup } = selection;

	const { button } = ui;
	const { undo, redo } = historyButtons(button, history);
	selectionMode(ui, select);
	const group = button({
		icon: groupIcon,
		label: "まとめる",
		action: toggleGroup,
	});
	const { closePanel, details } = panels(ui, {
		details: selection.details,
		readLayers,
		showPresets: session.showPresets,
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
	finishButtons(ui, session);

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

function finishButtons(ui: Surface, session: Options["session"]) {
	const { button } = ui;
	button({
		icon: closeIcon,
		label: "キャンセル",
		action: () => session.finish(true),
	});
	button({
		icon: checkIcon,
		label: "完了",
		action: () => void complete(ui, session),
	});
}
