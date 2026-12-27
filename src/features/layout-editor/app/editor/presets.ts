import type { Layout } from "../layout/render/canvas";
import { choosePresets } from "../presets/choose";
import type { listPresets } from "../presets/manual/list";
import type { writePresets } from "../presets/manual/save";
import type { Preset } from "../presets/snapshot/capture";
import type { Source } from "../session/selection";
import { draftPreset } from "./draft";
import { keepTargets } from "./keepTargets";
import type { Surface } from "./ui/components/surface";
import { presetPanel } from "./ui/presets";

interface PresetStore {
	listPresets: typeof listPresets;
	writePresets: typeof writePresets;
}

interface PresetsOptions {
	ui: Surface;
	layout: () => Layout;
	pending: () => Pick<Source, "target" | "pending"> | undefined;
	apply: (sources: Preset[], target: Preset) => boolean;
	storage: PresetStore;
}

export async function presets(options: PresetsOptions) {
	const { ui, layout, apply } = options;
	const { listPresets } = options.storage;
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
	async function submit(name: string, pattern: string) {
		try {
			const current = layout();
			const preset = await draftPreset({ name, pattern, all, current });

			if (active() && current === layout()) {
				void update({ name: preset.name, preset });
			}
		} catch (error) {
			ui.say(String(error));
		}
	}

	async function load(preset: Preset) {
		try {
			const sources = await choosePresets(all, preset);

			if (!active() || !apply(sources, preset)) {
				return;
			}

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
	| { name: string; preset: Preset; local?: never }
	| { name: string; preset?: never; local?: boolean };

function writer(options: PresetsOptions, active: () => boolean) {
	const {
		ui,
		storage: { listPresets },
	} = options;

	async function activate(preset: Preset) {
		const sources = await choosePresets(await listPresets(), preset);

		if (active()) {
			options.apply(sources, preset);
		}
	}

	return async function update(change: Change) {
		if (ui.panel.inert || !active()) {
			return;
		}

		ui.panel.inert = true;
		try {
			if (
				!(await store({
					change,
					active,
					storage: options.storage,
					pending: options.pending,
				}))
			) {
				return;
			}

			if (change.preset) {
				await activate(change.preset);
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
	pending,
	active,
	storage: { listPresets, writePresets },
}: {
	change: Change;
	pending: PresetsOptions["pending"];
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

		if (previous?.pattern === preset.pattern) {
			keepTargets(preset, { previous, source: pending() });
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
