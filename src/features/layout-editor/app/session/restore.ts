import { keys } from "@extension/settings/schema/keys";
import { sitePattern } from "@extension/site/pattern";
import { layoutKeys } from "../../storage/storageKeys";
import { key as automaticKey } from "../presets/automatic/key";
import { type Selection, scopeKey } from "../presets/automatic/scopes";
import { matchingPresets } from "../presets/manual/applicable";
import { combinePresets } from "../presets/manual/combine";
import { presetId } from "../presets/manual/identity";
import { key as manualKey } from "../presets/manual/key";
import type { Preset } from "../presets/snapshot/capture";

export async function restore(valid: () => boolean) {
	const { id, sites } = layoutKeys;
	const last = automaticKey();
	const named = manualKey();
	const scopes = scopeKey();
	const [local, sync] = await Promise.all([
		browser.storage.local.get([sites, keys.disabled, last, named, scopes]),
		browser.storage.sync.get([id, named]),
	]);

	const allowed = local[sites];

	if (
		!valid() ||
		!sync[id] ||
		local[keys.disabled]?.includes(id) ||
		!Array.isArray(allowed) ||
		!allowed.includes(sitePattern(location))
	) {
		return;
	}

	const list = matchingPresets(combinePresets(sync[named], local[named]));
	const history: Selection[] = local[scopes] ?? [];
	const saved: Saved | undefined = local[last];
	const selected = history.find((item) =>
		list.some(
			(preset) =>
				presetId(preset) === item.selection && preset.pattern === item.pattern,
		),
	);

	if (
		saved &&
		"preset" in saved &&
		saved.revision >= (selected?.revision ?? 0)
	) {
		return saved.preset;
	}

	if (selected) {
		return list.find((item) => presetId(item) === selected.selection);
	}

	return fallback({ list, history, saved });
}

type Saved =
	Preset | { selection: string } | { preset: Preset; revision: number };

function fallback({
	list,
	history,
	saved,
}: {
	list: Preset[];
	history: Selection[];
	saved?: Saved;
}) {
	if (saved && !("preset" in saved)) {
		const previous = "selection" in saved ? saved.selection : presetId(saved);

		if (!previous && "name" in saved) {
			return saved;
		}

		const match = list.find((item) => presetId(item) === previous);

		if (match) {
			return match;
		}
	}

	// 削除された選択と同じ範囲の別プリセットに勝手に切り替えない。
	return list.find(
		(item) => !history.some((entry) => entry.pattern === item.pattern),
	);
}
