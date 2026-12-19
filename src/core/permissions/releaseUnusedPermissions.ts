import { features } from "../../registry";
import type { Feature } from "../feature/defineFeature";
import type { Preferences } from "../storage/defaultSettings";
import { requiredPermissions } from "./requiredPermissions";

export async function releaseUnusedPermissions(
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
