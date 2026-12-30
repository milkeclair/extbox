import { IconButton } from "@ui/components/actions/IconButton";
import { CheckIcon } from "@ui/components/icons/Check";
import { CloseIcon } from "@ui/components/icons/Close";
import { ColumnsIcon } from "@ui/components/icons/Columns";
import { GroupIcon } from "@ui/components/icons/Group";
import { MoveIcon } from "@ui/components/icons/Move";
import { RedoIcon } from "@ui/components/icons/Redo";
import { ResetIcon } from "@ui/components/icons/Reset";
import { RowsIcon } from "@ui/components/icons/Rows";
import { SimilarIcon } from "@ui/components/icons/Similar";
import { UndoIcon } from "@ui/components/icons/Undo";
import { UngroupIcon } from "@ui/components/icons/Ungroup";
import { Divider } from "@ui/layouts/toolbar/Divider";
import type { Properties } from "./components/properties";
import type { Surface } from "./components/surface";
import type { Layers } from "./layers";
import { panels } from "./panels";
import { type ScopeActions, ScopeSelect } from "./ScopeSelect";

interface Options {
	ui: Surface;
	selection: {
		select: (nodes: HTMLElement[]) => void;
		toggleGroup: () => void;
		details: () => Properties;
		similar: { isPressed: boolean; toggle: () => void };
	};
	layers: () => Layers;
	history: {
		undo: () => void;
		redo: () => void;
		available: () => { undo: boolean; redo: boolean };
	};
	session: {
		finish: (shouldCancel: boolean) => void;
		reset: () => void;
		save: () => Promise<void>;
		scope: ScopeActions;
	};
}

function SelectionTools({
	host,
	selection,
	render,
}: {
	host: HTMLElement;
	selection: Options["selection"];
	render: () => void;
}) {
	const { axis, free } = host.dataset;
	const { select, toggleGroup, similar, details } = selection;
	const { items, current } = details();
	const grouped = Boolean(current.group);

	function choose(mode: string) {
		host.dataset.axis = axis === mode ? "block" : mode;
		select([]);
	}

	return (
		<>
			<IconButton
				icon={ColumnsIcon}
				label="列ごと選択"
				aria-pressed={axis === "column"}
				onClick={() => choose("column")}
			/>
			<IconButton
				icon={RowsIcon}
				label="行ごと選択"
				aria-pressed={axis === "row"}
				onClick={() => choose("row")}
			/>
			<IconButton
				icon={MoveIcon}
				label="自由配置"
				aria-pressed={free === "true"}
				onClick={() => {
					host.dataset.free = String(free !== "true");
					render();
				}}
			/>
			<IconButton
				icon={grouped ? UngroupIcon : GroupIcon}
				label={grouped ? "解除" : "まとめる"}
				disabled={items.length < 2}
				onClick={toggleGroup}
			/>
			<IconButton
				id="similar"
				icon={SimilarIcon}
				label="類似要素の幅を揃える"
				aria-pressed={similar.isPressed}
				onClick={similar.toggle}
			/>
		</>
	);
}

export function toolbar(options: Options) {
	const { ui, selection, history, session } = options;
	const panel = panels(ui, {
		details: selection.details,
		readLayers: options.layers,
		showPresets: session.scope.showPresets,
		render,
	});

	function reset() {
		panel.closePanel();
		session.reset();
		selection.select([]);
	}

	function render() {
		const available = history.available();
		ui.display(
			"tools",
			<>
				<ScopeSelect scope={session.scope} close={panel.closePanel} />
				<IconButton
					icon={UndoIcon}
					label="戻す"
					disabled={!available.undo}
					onClick={history.undo}
				/>
				<IconButton
					icon={RedoIcon}
					label="やり直す"
					disabled={!available.redo}
					onClick={history.redo}
				/>
				<Divider />
				<SelectionTools host={ui.host} selection={selection} render={render} />
				{panel.controls()}
				<IconButton icon={ResetIcon} label="初期配置" onClick={reset} />
				<Divider />
				<IconButton
					icon={CloseIcon}
					label="キャンセル"
					onClick={() => session.finish(true)}
				/>
				<IconButton
					icon={CheckIcon}
					label="完了"
					onClick={() => void complete(ui, session)}
				/>
			</>,
		);
	}

	function details() {
		panel.details();
		render();
	}

	return { render, details, closePanel: panel.closePanel };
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
