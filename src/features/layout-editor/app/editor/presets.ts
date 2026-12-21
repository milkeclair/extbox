import type { Layout } from "../layout/canvas";
import type { capturePreset, Preset } from "../presets/capture";
import type { matchingPresets } from "../presets/manual/applicable";
import type { listPresets } from "../presets/manual/list";
import type { writePresets } from "../presets/manual/save";
import type { restorePreset } from "../presets/restore";
import { presetPanel } from "./ui/presets";
import type { Surface } from "./ui/surface";

interface PresetStore {
	capturePreset: typeof capturePreset;
	matchingPresets: typeof matchingPresets;
	listPresets: typeof listPresets;
	writePresets: typeof writePresets;
	restorePreset: typeof restorePreset;
}

interface PresetsOptions {
	ui: Surface;
	layout: () => Layout;
	apply: (layout: Layout) => void;
	isSynced: boolean;
	storage: PresetStore;
}

export async function presets(options: PresetsOptions) {
	const { ui, layout, apply, isSynced } = options;
	const { capturePreset, matchingPresets, listPresets, restorePreset } =
		options.storage;
	const url = location.href;
	const panel = presetPanel({ ui, isSynced, submit });
	const all = await listPresets(isSynced);
	function active() {
		return ui.host.isConnected && panel.active() && url === location.href;
	}

	if (!active()) {
		return;
	}

	const matching = new Set(matchingPresets(all));

	const update = writer(options, active);
	function submit(name: string, pattern: string) {
		try {
			const preset = capturePreset({ name, pattern, layout: layout() });

			if (!preset.entries.length) {
				return ui.say("今回のみの領域はプリセットに保存できません");
			}

			void update(preset.name, preset);
		} catch (error) {
			ui.say(String(error));
		}
	}

	function load(preset: Preset) {
		try {
			const result = restorePreset(preset);

			if (!result) {
				return ui.say("一致する領域が見つかりません");
			}

			apply(result);
			ui.say("配置を適用しました");
		} catch {
			ui.say("保存した配置を読み込めません");
		}
	}

	panel.show(
		all.map((preset) => ({
			name: preset.name,
			pattern: preset.pattern,
			enabled: matching.has(preset),
			load: () => load(preset),
			remove: () => void update(preset.name),
		})),
	);
}

function writer(options: PresetsOptions, active: () => boolean) {
	const { ui } = options;

	return async function update(name: string, preset?: Preset) {
		if (ui.panel.inert || !active()) {
			return;
		}

		ui.panel.inert = true;
		try {
			if (!(await store({ name, preset, active, options }))) {
				return;
			}

			ui.say("保存しました。自動復元はポップアップで有効にできます");
			await presets(options);
		} catch {
			if (!active()) {
				return;
			}

			ui.say("保存に失敗しました。同期容量を確認してください");
		} finally {
			ui.panel.inert = false;
		}
	};
}

function overwrite(preset: Preset | undefined, isExisting: boolean) {
	return !preset || !isExisting || confirm("同名の配置を上書きしますか？");
}

async function store({
	name,
	preset,
	active,
	options,
}: {
	name: string;
	preset?: Preset;
	active: () => boolean;
	options: Pick<PresetsOptions, "storage" | "isSynced">;
}) {
	const {
		isSynced,
		storage: { listPresets, writePresets },
	} = options;
	const latest = await listPresets(isSynced);

	if (!active()) {
		return;
	}

	const others = latest.filter((entry) => entry.name !== name);

	if (!overwrite(preset, others.length !== latest.length)) {
		return;
	}

	await writePresets(preset ? [preset, ...others] : others, isSynced);

	if (!active()) {
		return;
	}

	return true;
}
