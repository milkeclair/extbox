import { releaseUnusedPermissions } from "../permissions/releaseUnusedPermissions";
import type { Preferences } from "../storage/Preferences";
import { saveSetting } from "../storage/saveSetting";
import type { Feature } from "./Feature";

export async function disableFeature(feature: Feature, settings: Preferences) {
	await saveSetting(feature.id, false);
	await releaseUnusedPermissions(feature, settings);
}
