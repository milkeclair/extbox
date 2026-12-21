import type { Feature } from "@extension/feature/define";

export function requiredPermissions(feature: Pick<Feature, "access">) {
	return {
		origins: feature.access?.matches ?? [],
		permissions: feature.access?.permissions ?? [],
	};
}
