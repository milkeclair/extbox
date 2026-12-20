import { requiredPermissions } from "@core/permissions/requiredPermissions";
import type { Preferences } from "@core/settings/feature/values";
import { saveSetting } from "@core/settings/sync/save";
import { features } from "@generated/features";
import type { Feature } from "./defineFeature";

export async function disableFeature(feature: Feature, settings: Preferences) {
	await saveSetting(feature.id, false);
	await releaseUnusedPermissions(feature, settings);
}

async function releaseUnusedPermissions(
	feature: Feature,
	syncedSettings: Preferences,
) {
	// Firefox の権限は拡張全体で共有されるため、一括解除すると他の機能も止まる。
	const otherEnabledFeatures = features.filter(
		({ id }) => id !== feature.id && syncedSettings[id],
	);

	const sharedOrigins = new Set(
		otherEnabledFeatures.flatMap((other) => other.matches ?? []),
	);
	const sharedPermissions = new Set(
		otherEnabledFeatures.flatMap((other) => other.permissions ?? []),
	);

	const requested = requiredPermissions(feature);
	const origins = requested.origins.filter(
		(origin) => !sharedOrigins.has(origin),
	);
	const permissions = requested.permissions.filter(
		(permission) => !sharedPermissions.has(permission),
	);

	if (origins.length || permissions.length)
		await browser.permissions.remove({ origins, permissions });
}
