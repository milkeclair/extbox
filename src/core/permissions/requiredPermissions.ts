import type { Feature } from "../feature/Feature";

export function requiredPermissions(feature: Feature) {
	return {
		origins: feature.matches ?? [],
		permissions: feature.permissions ?? [],
	};
}
