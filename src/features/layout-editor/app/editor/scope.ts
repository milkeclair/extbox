import type { canvas } from "../layout/render/canvas";
import type { Preset } from "../presets/snapshot/capture";
import { editLayout } from "../presets/snapshot/editLayout";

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
	function current() {
		return selection.source(edits.current);
	}

	function choose(index: number) {
		const source = current();
		const target = source?.presets[index];

		if (!source || !target) {
			showPresets();

			return;
		}

		if (
			source.original === edits.current ||
			confirm("未保存の変更を破棄して編集先を切り替えますか？")
		) {
			switchTarget(options, { sources: source.presets, target });
		}
	}

	function showPresets() {
		session.showPresets(ui, (sources, target) =>
			switchTarget(options, { sources, target }),
		);
	}

	return { current, choose, showPresets };
}

function switchTarget(
	{ editor, session, refresh }: Options,
	{ sources, target }: { sources: Preset[]; target: Preset },
) {
	const { ui, edits, view } = editor;
	const { selection } = session;

	const layout = editLayout(sources, target);

	if (!view.apply(layout)) {
		ui.say("現在の画面に配置が収まりません");

		return false;
	}

	selection.remember(layout, { presets: sources, target });
	edits.commit(layout, "switch");
	refresh();

	return true;
}
