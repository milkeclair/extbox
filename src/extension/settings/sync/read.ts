import type { Feature } from "@extension/feature/define";
import { defaultSettings } from "@extension/settings/schema/defaults";
import { parseSettings } from "@extension/settings/schema/parse";
import { normalizeIds } from "@extension/settings/schema/rename";

export async function readSyncedSettings(features: Feature[]) {
	const defaults = defaultSettings(features);
	const previous = features.flatMap(({ info: { previousId } }) =>
		previousId ? [previousId] : [],
	);
	const saved = await browser.storage.sync.get([
		...Object.keys(defaults),
		...previous,
	]);
	normalizeIds(features, { sync: saved });

	return parseSettings(saved, defaults);
}
