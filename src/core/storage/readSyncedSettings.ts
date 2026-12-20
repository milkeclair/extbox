import { defaultSettings } from "./defaultSettings";
import { parseSettings } from "./parseSettings";

export async function readSyncedSettings() {
	const defaults = defaultSettings();
	const saved: unknown = await browser.storage.sync.get(Object.keys(defaults));

	return parseSettings(saved, defaults);
}
