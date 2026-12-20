import { defaultSettings } from "@core/settings/defaults";
import { parseSettings } from "@core/settings/parse";

export async function readSyncedSettings() {
	const defaults = defaultSettings();
	const saved: unknown = await browser.storage.sync.get(Object.keys(defaults));

	return parseSettings(saved, defaults);
}
