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
import { compose } from "../presets/snapshot/compose";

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

	const list = combinePresets(sync[named], local[named]);
	const history: Selection[] = local[scopes] ?? [];
	const saved: Saved | undefined = local[last];
	const sources = matchingPresets(list, history);

	const active = withPage({ sources, history, saved, list });
	const revision = saved && "preset" in saved ? saved.revision : -1;
	const choice = history.find(
		(item) =>
			item.revision > revision &&
			active.some((preset) => presetId(preset) === item.selection),
	);
	const target =
		choice && active.find((preset) => presetId(preset) === choice.selection);

	return compose(active, target);
}

type Saved =
	Preset | { selection: string } | { preset: Preset; revision: number };

function withPage({
	sources,
	history,
	saved,
	list,
}: {
	sources: Preset[];
	history: Selection[];
	saved?: Saved;
	list: Preset[];
}) {
	if (!saved) {
		return sources;
	}

	const exact = history.find((item) => item.pattern === location.pathname);

	if ("preset" in saved) {
		if (
			exact &&
			exact.revision > saved.revision &&
			sources.some((preset) => presetId(preset) === exact.selection)
		) {
			return sources;
		}

		return [
			...sources.filter((item) => item.pattern !== location.pathname),
			saved.preset,
		];
	}

	const id = "selection" in saved ? saved.selection : presetId(saved);
	const previous = id ? list.find((item) => presetId(item) === id) : undefined;

	if (previous && !history.some((item) => item.pattern === previous.pattern)) {
		return matchingPresets([previous, ...list], history);
	}

	if (!id && "entries" in saved && !exact) {
		return [
			...sources.filter((item) => item.pattern !== location.pathname),
			{ ...saved, pattern: location.pathname },
		];
	}

	return sources;
}
