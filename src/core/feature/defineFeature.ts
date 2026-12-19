import type { Feature } from "./Feature";

export function defineFeature(feature: Omit<Feature, "id">) {
	return feature;
}
