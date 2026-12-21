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
	const undo = button({ label: "戻す", action: history.undo });
	const redo = button({ label: "やり直す", action: history.redo });

	divider(redo);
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
			showPresets();
		},
	});
	divider(
		button({
			label: "初期配置",
			action: () => {
				closePanel();
				session.reset();
				select([]);
			},
		}),
	);
	button({ label: "キャンセル", action: () => finish(true) });
	button({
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

function divider(after: HTMLButtonElement) {
	const line = document.createElement("span");
	line.className = "divider";
	after.after(line);
}

function selectionMode(
	ui: Pick<Surface, "button" | "host">,
	select: Options["selection"]["select"],
) {
	const column = ui.button({ label: "列ごと", action: () => choose("column") });
	const row = ui.button({ label: "行ごと", action: () => choose("row") });
	const free = ui.button({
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
