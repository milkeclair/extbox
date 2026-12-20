import { getLocallyDisabledIds } from "./device/disabled";
import { readSyncedSettings } from "./sync/read";

export async function readEffectiveSettings() {
	const effectiveSettings = await readSyncedSettings();

	for (const id of await getLocallyDisabledIds()) effectiveSettings[id] = false;

	return effectiveSettings;
}
