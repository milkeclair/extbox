import { getLocallyDisabledIds } from "./getLocallyDisabledIds";
import { readSyncedSettings } from "./readSyncedSettings";

export async function readEffectiveSettings() {
	const effectiveSettings = await readSyncedSettings();

	for (const id of await getLocallyDisabledIds()) effectiveSettings[id] = false;

	return effectiveSettings;
}
