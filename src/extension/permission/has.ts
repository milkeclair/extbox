import type { Feature } from "@extension/feature/define";
import { requiredPermissions } from "./required";

export async function hasPermissions(feature: Pick<Feature, "access">) {
	const required = requiredPermissions(feature);

	return (
		!(required.origins.length || required.permissions.length) ||
		browser.permissions.contains(required)
	);
}
