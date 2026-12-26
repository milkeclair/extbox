import { createSelect } from "@ui/components/forms/select";
import type { canvas } from "../layout/render/canvas";
import type { Preset } from "../presets/snapshot/capture";
import { compose } from "../presets/snapshot/compose";
import { restorePreset } from "../presets/snapshot/restore";
import type { Source } from "../session/selection";
import type { Callbacks } from "./callbacks";
import type { history } from "./editing/history";
import type { Surface } from "./ui/components/surface";

interface Options {
	editor: {
		ui: Surface;
		edits: ReturnType<typeof history<HTMLElement>>;
		view: ReturnType<typeof canvas>;
	};
	session: Pick<Callbacks, "selection" | "showPresets">;
	refresh: () => void;
}

export function scopeControl(options: Options) {
	const { editor, session } = options;
	const { ui, edits } = editor;
	const { selection } = session;
	const control = createSelect("編集先");
	control.id = "scope";

	function showPresets() {
		session.showPresets(ui, (sources, target) =>
			switchTarget(options, { sources, target }),
		);
	}

	function update() {
		const source = selection.source(edits.current);
		populate(control, source);
	}

	function bind({
		undo,
		closePanel,
	}: {
		undo: HTMLButtonElement;
		closePanel: () => void;
	}) {
		undo.before(control);
		control.onchange = () => {
			const source = selection.source(edits.current);
			const target = source?.presets[control.selectedIndex];
			update();
			closePanel();

			if (source && target) {
				if (
					source.original === edits.current ||
					confirm("未保存の変更を破棄して編集先を切り替えますか？")
				) {
					switchTarget(options, { sources: source.presets, target });
				}

				return;
			}

			ui.panel.hidden = false;
			showPresets();
		};
	}

	return { bind, update, showPresets };
}

function switchTarget(
	{ editor, session, refresh }: Options,
	{ sources, target }: { sources: Preset[]; target: Preset },
) {
	const { ui, edits, view } = editor;
	const { selection } = session;

	const preview = compose(sources.slice(0, sources.indexOf(target) + 1));

	if (!preview) {
		return false;
	}

	const layout = restorePreset(preview) ?? new Map();

	if (!view.apply(layout)) {
		ui.say("現在の画面に配置が収まりません");

		return false;
	}

	selection.remember(layout, { presets: sources, target });
	edits.commit(layout, "switch");
	refresh();

	return true;
}

function populate(control: HTMLSelectElement, source: Source | undefined) {
	const list = source?.presets ?? [];
	control.replaceChildren(
		...list.map(
			(item) => new Option(`${item.name}（${item.pattern}）`, item.pattern),
		),
	);
	control.add(new Option("＋ プリセットを作成", ""));

	if (!source) {
		const placeholder = new Option("編集先", "none");
		placeholder.disabled = true;
		control.prepend(placeholder);
	}

	control.value = source?.target.pattern ?? "none";
	control.title = source?.target.name ?? "";
}
