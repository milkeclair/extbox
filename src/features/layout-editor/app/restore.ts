import { keys } from "@extension/settings/keys";
import { sitePattern } from "@extension/site/pattern";
import { layoutKeys } from "../storageKeys";
import { key as automaticKey } from "./presets/automatic/key";
import type { Preset } from "./presets/capture";
import { matchingPresets } from "./presets/manual/applicable";
import { combinePresets } from "./presets/manual/combine";
import { key as manualKey } from "./presets/manual/key";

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

	const saved: Preset | undefined = local[last];

	return saved ?? matchingPresets(combinePresets(sync[named], local[named]))[0];
}
