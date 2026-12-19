import { features } from "../../registry";
import type { Feature } from "../feature/defineFeature";
import type { Preferences } from "../storage/sync";

export function requiredPermissions(feature: Feature) {
	return {
		origins: feature.matches ?? [],
		permissions: feature.permissions ?? [],
	};
}

export async function hasPermissions(feature: Feature) {
	return (
		!(feature.matches?.length || feature.permissions?.length) ||
		browser.permissions.contains(requiredPermissions(feature))
	);
}

export async function releaseUnusedPermissions(
	feature: Feature,
	state: Preferences,
) {
	// Firefox の権限は拡張全体で共有されるため、一括解除すると他の機能も止まる。
	const otherFeatures = features.filter(
		({ id }) => id !== feature.id && state[id],
	);
	const sharedOrigins = new Set(
		otherFeatures.flatMap((other) => other.matches ?? []),
	);
	const sharedPermissions = new Set(
		otherFeatures.flatMap((other) => other.permissions ?? []),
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

export async function requestPermissions(feature: Feature) {
	const granted = await browser.permissions.request(
		requiredPermissions(feature),
	);

	if (!granted) throw Error("権限が必要です");
}
