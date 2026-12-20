import type { Feature } from "@core/feature/define";
import { requiredPermissions } from "./required";

export async function hasPermissions(feature: Feature) {
	return (
		!(feature.matches?.length || feature.permissions?.length) ||
		browser.permissions.contains(requiredPermissions(feature))
	);
}
