import { shortcutSites } from "@adapter/commands/origins";
import { parseShortcut } from "@contracts/validate";
import { featureCommands } from "@extension/commands/commands";
import { requiredPermissions } from "@extension/permission/required";
import type { Preferences } from "@extension/settings/feature/values";
import { saveSetting } from "@extension/settings/sync/save";
import type { Feature } from "./define";

interface DisableOptions {
	features: Feature[];
	feature: Feature;
	settings: Preferences;
}

export async function disableFeature({
	features,
	feature,
	settings,
}: DisableOptions) {
	await saveSetting({ key: feature.id, isEnabled: false });
	await releaseUnusedPermissions({ features, feature, settings });
}

async function releaseUnusedPermissions({
	features,
	feature,
	settings: syncedSettings,
}: DisableOptions) {
	// Firefox の権限は拡張全体で共有されるため、一括解除すると他の機能も止まる。
	const otherEnabledFeatures = features.filter(
		({ id }) => id !== feature.id && syncedSettings[id],
	);

	const sharedOrigins = new Set(
		otherEnabledFeatures.flatMap((other) => requiredPermissions(other).origins),
	);

	if (
		otherEnabledFeatures.some((other) =>
			featureCommands(other).some(
				({ setting }) => parseShortcut(syncedSettings[setting])?.length,
			),
		)
	) {
		for (const site of shortcutSites) {
			sharedOrigins.add(site);
		}
	}

	const sharedPermissions = new Set(
		otherEnabledFeatures.flatMap((other) => other.access?.permissions ?? []),
	);

	const requested = requiredPermissions(feature);
	const origins = requested.origins.filter(
		(origin) => !sharedOrigins.has(origin),
	);
	const permissions = requested.permissions.filter(
		(permission) => !sharedPermissions.has(permission),
	);

	if (origins.length || permissions.length) {
		await browser.permissions.remove({ origins, permissions });
	}
}
