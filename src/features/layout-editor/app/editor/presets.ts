import type { Layout } from "../layout/render/canvas";
import type { listPresets } from "../presets/manual/list";
import type { writePresets } from "../presets/manual/save";
import type { capturePreset, Preset } from "../presets/snapshot/capture";
import { mergeEntries } from "../presets/snapshot/merge";
import type { restorePreset } from "../presets/snapshot/restore";
import type { Surface } from "./ui/components/surface";
import { presetPanel } from "./ui/presets";

interface PresetStore {
	capturePreset: typeof capturePreset;
	listPresets: typeof listPresets;
	writePresets: typeof writePresets;
	restorePreset: typeof restorePreset;
}

interface PresetsOptions {
	ui: Surface;
	layout: () => Layout;
	apply: (layout: Layout) => boolean;
	storage: PresetStore;
	remember: (layout: Layout, preset: Preset) => void;
}

export async function presets(options: PresetsOptions) {
	const { ui, layout, apply } = options;
	const { capturePreset, listPresets, restorePreset } = options.storage;
	const url = location.href;
	const panel = presetPanel({ ui, submit });
	const all = await listPresets();
	function active() {
		return ui.host.isConnected && panel.active() && url === location.href;
	}

	if (!active()) {
		return;
	}

	const update = writer(options, active);
	function submit(name: string, pattern: string) {
		try {
			const current = layout();
			const preset = capturePreset({ name, pattern, layout: current });

			if (!preset.entries.length) {
				return ui.say("今回のみの領域はプリセットに保存できません");
			}

			void update({ name: preset.name, preset, current });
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

			if (!apply(result)) {
				return ui.say("現在の画面に配置が収まりません");
			}

			options.remember(layout(), preset);
			ui.say("");
		} catch {
			ui.say("保存した配置を読み込めません");
		}
	}

	panel.show(
		all.map((preset) => ({
			name: preset.local ? `${preset.name}（端末内）` : preset.name,
			pattern: preset.pattern,
			load: () => load(preset),
			remove: () => void update({ name: preset.name, local: preset.local }),
		})),
	);
}

type Change =
	| { name: string; preset: Preset; current: Layout; local?: never }
	| { name: string; preset?: never; local?: boolean };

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

			if (change.preset) {
				options.remember(change.current, change.preset);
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

const idWords = 4;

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

	if (preset) {
		const previous = latest.find(
			(entry) => entry.name === name && !entry.local,
		);

		if (previous?.pattern === preset.pattern && preset.pattern.includes("*")) {
			preset.entries = mergeEntries(previous.entries, preset.entries);
		}

		preset.id = previous
			? (previous.id ?? `name:${name}`)
			: crypto.getRandomValues(new Uint32Array(idWords)).join("-");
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
