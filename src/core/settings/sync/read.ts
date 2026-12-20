import type { Feature } from "@core/feature/define";
import { defaultSettings } from "@core/settings/defaults";
import { parseSettings } from "@core/settings/parse";

export async function readSyncedSettings(features: Feature[]) {
	const defaults = defaultSettings(features);
	const saved: unknown = await browser.storage.sync.get(Object.keys(defaults));

	return parseSettings(saved, defaults);
}
