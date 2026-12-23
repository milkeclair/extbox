import { keys } from "@extension/settings/schema/keys";
import { sitePattern } from "@extension/site/pattern";
import { layoutKeys } from "../../storage/storageKeys";
import { key as automaticKey } from "../presets/automatic/key";
import { matchingPresets } from "../presets/manual/applicable";
import { combinePresets } from "../presets/manual/combine";
import { presetId } from "../presets/manual/identity";
import { key as manualKey } from "../presets/manual/key";
import type { Preset } from "../presets/snapshot/capture";

export async function restore(valid: () => boolean) {
	const { id, sites } = layoutKeys;
	const last = automaticKey();
	const named = manualKey();
	const [local, sync] = await Promise.all([
		browser.storage.local.get([sites, keys.disabled, last, named]),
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

	const saved: Preset | { selection: string } | undefined = local[last];
	const list = combinePresets(sync[named], local[named]);

	if (!saved) {
		return matchingPresets(list)[0];
	}

	if ("selection" in saved) {
		return list.find((item) => presetId(item) === saved.selection);
	}

	const previous = presetId(saved);

	return previous ? list.find((item) => presetId(item) === previous) : saved;
}
