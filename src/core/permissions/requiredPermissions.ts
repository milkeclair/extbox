import type { Feature } from "../feature/defineFeature";

export function requiredPermissions(feature: Feature) {
	return {
		origins: feature.matches ?? [],
		permissions: feature.permissions ?? [],
	};
}
