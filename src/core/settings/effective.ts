import type { Feature } from "@core/feature/define";
import { getLocallyDisabledIds } from "./device/disabled";
import { readSyncedSettings } from "./sync/read";

export async function readEffectiveSettings(features: Feature[]) {
	const effectiveSettings = await readSyncedSettings(features);

	for (const id of await getLocallyDisabledIds(features)) {
		effectiveSettings[id] = false;
	}

	return effectiveSettings;
}
