import { keys } from "@extension/settings/keys";
import { sitePattern } from "@extension/site/pattern";
import { layoutKeys } from "../storageKeys";
import { readLayout } from "./presets/automatic/read";
import { matchingPresets } from "./presets/manual/applicable";
import { listPresets } from "./presets/manual/list";

export async function restore(valid: () => boolean) {
	const { id, sites } = layoutKeys;
	const syncKey = layoutKeys.sync(location.origin);
	const [local, settings] = await Promise.all([
		browser.storage.local.get([syncKey, sites, keys.disabled]),
		browser.storage.sync.get(id),
	]);
	const allowed = local[sites];

	if (
		!valid() ||
		!settings[id] ||
		local[keys.disabled]?.includes(id) ||
		!Array.isArray(allowed) ||
		!allowed.includes(sitePattern(location))
	) {
		return;
	}

	const saved = await readLayout();

	if (!valid() || saved !== undefined) {
		return saved;
	}

	const list = await listPresets(local[syncKey] === true);

	if (valid()) {
		return matchingPresets(list)[0];
	}
}
