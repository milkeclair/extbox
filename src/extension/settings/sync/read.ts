import type { Feature } from "@extension/feature/define";
import { defaultSettings } from "@extension/settings/defaults";
import { parseSettings } from "@extension/settings/parse";

export async function readSyncedSettings(features: Feature[]) {
	const defaults = defaultSettings(features);
	const saved: unknown = await browser.storage.sync.get(Object.keys(defaults));

	return parseSettings(saved, defaults);
}
