import type { Feature } from "@extension/feature/define";

export function requiredPermissions(feature: Pick<Feature, "access">) {
	return {
		origins: [
			...new Set([
				...(feature.access?.matches ?? []),
				...(feature.access?.origins ?? []),
			]),
		],
		permissions: feature.access?.permissions ?? [],
	};
}
