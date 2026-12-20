import type { Feature } from "@core/feature/defineFeature";
import { requiredPermissions } from "./requiredPermissions";

export async function hasPermissions(feature: Feature) {
	return (
		!(feature.matches?.length || feature.permissions?.length) ||
		browser.permissions.contains(requiredPermissions(feature))
	);
}
