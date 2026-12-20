import type { Feature } from "@core/feature/define";

export function requiredPermissions(feature: Feature) {
	return {
		origins: feature.matches ?? [],
		permissions: feature.permissions ?? [],
	};
}
