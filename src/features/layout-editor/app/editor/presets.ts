import type { Layout } from "../features/arrangement/canvas";
import { capturePreset, type Preset } from "../features/presets/capture";
import { matchingPresets } from "../features/presets/manual/applicable";
import { listPresets } from "../features/presets/manual/list";
import { writePresets } from "../features/presets/manual/save";
import { restorePreset } from "../features/presets/restore";
import { presetPanel } from "../ui/presets";
import type { Surface } from "../ui/surface";

interface PresetsOptions {
	ui: Surface;
	layout: () => Layout;
	apply: (layout: Layout) => void;
	isSynced: boolean;
}

export async function presets(options: PresetsOptions) {
	const { ui, layout, apply, isSynced } = options;
	const panel = presetPanel({ ui, isSynced, submit });
	const all = await listPresets(isSynced);
	const matching = new Set(matchingPresets(all));

	async function update(next: Preset[]) {
		try {
			await writePresets(next, isSynced);
			ui.say("保存しました。自動復元はポップアップで有効にできます");

			if (panel.active()) {
				await presets(options);
			}
		} catch {
			ui.say("保存に失敗しました。同期容量を確認してください");
		}
	}

	function submit(name: string, pattern: string) {
		try {
			const preset = capturePreset({ name, pattern, layout: layout() });
			const others = all.filter((entry) => entry.name !== preset.name);

			if (
				others.length === all.length ||
				confirm("同名の配置を上書きしますか？")
			) {
				void update([preset, ...others]);
			}
		} catch (error) {
			ui.say(String(error));
		}
	}

	function remove(preset: Preset) {
		void update(all.filter((entry) => entry !== preset));
	}

	function load(preset: Preset) {
		const result = restorePreset(preset);

		if (!result) {
			return ui.say("一致する領域が見つかりません");
		}

		apply(result);
		ui.say("配置を適用しました");
	}

	panel.show(
		all.map((preset) => ({
			name: preset.name,
			pattern: preset.pattern,
			enabled: matching.has(preset),
			load: () => load(preset),
			remove: () => remove(preset),
		})),
	);
}
