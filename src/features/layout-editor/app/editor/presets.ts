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
	storage: PresetStore;
}

export async function presets(options: PresetsOptions) {
	const { ui, layout, apply } = options;
	const { capturePreset, matchingPresets, listPresets, restorePreset } =
		options.storage;
	const url = location.href;
	const panel = presetPanel({ ui, submit });
	const all = await listPresets();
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

			void update({ name: preset.name, preset });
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
			name: preset.local ? `${preset.name}（端末内）` : preset.name,
			pattern: preset.pattern,
			enabled: matching.has(preset),
			load: () => load(preset),
			remove: () => void update({ name: preset.name, local: preset.local }),
		})),
	);
}

interface Change {
	name: string;
	preset?: Preset;
	local?: boolean;
}

function writer(options: PresetsOptions, active: () => boolean) {
	const { ui } = options;

	return async function update(change: Change) {
		if (ui.panel.inert || !active()) {
			return;
		}

		ui.panel.inert = true;
		try {
			if (!(await store({ change, active, storage: options.storage }))) {
				return;
			}

			ui.say(change.preset ? "保存しました" : "削除しました");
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
	change: { name, preset, local },
	active,
	storage: { listPresets, writePresets },
}: {
	change: Change;
	active: () => boolean;
	storage: Pick<PresetStore, "listPresets" | "writePresets">;
}) {
	const latest = await listPresets();

	if (!active()) {
		return;
	}

	const others = latest.filter(
		(entry) => entry.name !== name || entry.local !== local,
	);

	if (!overwrite(preset, others.length !== latest.length)) {
		return;
	}

	await writePresets(
		preset ? [preset, ...others] : others,
		local ? "local" : "sync",
	);

	if (!active()) {
		return;
	}

	return true;
}
