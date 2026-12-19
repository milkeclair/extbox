import { releaseUnusedPermissions } from "../permissions/releaseUnusedPermissions";
import type { Preferences } from "../storage/defaultSettings";
import { saveSetting } from "../storage/saveSetting";
import type { Feature } from "./defineFeature";

export async function disableFeature(feature: Feature, settings: Preferences) {
	await saveSetting(feature.id, false);
	await releaseUnusedPermissions(feature, settings);
}
