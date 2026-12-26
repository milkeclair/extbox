import type { Layout } from "../layout/render/canvas";
import { saveLayout } from "../presets/automatic/save";
import { presetId } from "../presets/manual/identity";
import { listPresets } from "../presets/manual/list";
import { writePresets } from "../presets/manual/save";
import { capturePreset, type Preset } from "../presets/snapshot/capture";
import { mergeEntries } from "../presets/snapshot/merge";

async function update({
	preset,
	layout,
	valid,
}: {
	preset: Preset;
	layout: Layout;
	valid: () => boolean;
}) {
	const url = location.href;
	const entries = layout.size
		? capturePreset({ name: preset.name, pattern: preset.pattern, layout })
				.entries
		: [];
	const presets = await listPresets();

	if (!valid() || location.href !== url) {
		throw Error("ページが変わったため保存を中止しました");
	}

	const current = presets.find((item) => presetId(item) === presetId(preset));

	if (!current || JSON.stringify(current) !== JSON.stringify(preset)) {
		throw Error(
			"編集開始後に配置が変更または削除されました。配置を選び直してください",
		);
	}

	const updated = {
		...current,
		entries: mergeEntries(current.entries, entries),
	};
	await writePresets(
		presets.map((item) => (item === current ? updated : item)),
		current.local ? "local" : "sync",
	);

	return updated;
}

export function presetSelection() {
	// 編集ごとに Layout が変わる。履歴を戻した場合もその時点の保存先を使う。
	const sources = new WeakMap<Layout, { preset: Preset; original: Layout }>();

	function remember(layout: Layout, preset: Preset) {
		sources.set(layout, { preset, original: layout });
	}

	function inherit(previous: Layout, next: Layout) {
		const source = sources.get(previous);

		if (source && presetId(source.preset)) {
			sources.set(next, source);
		}
	}

	async function save(layout: Layout, valid: () => boolean) {
		const source = sources.get(layout);

		if (!source || source.original === layout) {
			return saveLayout(source?.preset ?? layout, valid);
		}

		const updated = await update({ preset: source.preset, layout, valid });

		if (valid()) {
			remember(layout, updated);
			await saveLayout(updated, valid);
		}
	}

	return {
		remember,
		inherit,
		save,
		current: (layout: Layout) => sources.get(layout)?.preset,
	};
}
