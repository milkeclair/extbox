import type { Feature } from "@extension/feature/define";
import { disabledIds } from "./device/disabled";
import { readSyncedSettings } from "./sync/read";

export async function readEffectiveSettings(features: Feature[]) {
	const effectiveSettings = await readSyncedSettings(features);

	for (const id of await disabledIds(features)) {
		effectiveSettings[id] = false;
	}

	return effectiveSettings;
}
