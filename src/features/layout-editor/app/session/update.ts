import type { Layout } from "../layout/render/canvas";
import { presetId } from "../presets/manual/identity";
import { listPresets } from "../presets/manual/list";
import { writePresets } from "../presets/manual/save";
import { capturePreset, type Preset } from "../presets/snapshot/capture";
import { mergeEntries } from "../presets/snapshot/merge";

export async function updatePreset({
	preset,
	pending,
	layout,
	valid,
}: {
	preset: Preset;
	pending?: Preset["entries"];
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
		entries: mergeEntries(pending ?? current.entries, entries),
	};
	await writePresets(
		presets.map((item) => (item === current ? updated : item)),
		current.local ? "local" : "sync",
	);

	return updated;
}
