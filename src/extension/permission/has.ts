import type { Feature } from "@extension/feature/define";
import { requiredPermissions } from "./required";

export async function hasPermissions(feature: Pick<Feature, "access">) {
	return (
		!(feature.access?.matches?.length || feature.access?.permissions?.length) ||
		browser.permissions.contains(requiredPermissions(feature))
	);
}
