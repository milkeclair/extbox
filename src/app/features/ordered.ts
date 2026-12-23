import type { Feature } from "@extension/feature/define";
import type { Preferences } from "@extension/settings/feature/values";
import { keys } from "@extension/settings/schema/keys";

export function orderedFeatures(features: Feature[], settings: Preferences) {
	const order = settings[keys.order];

	if (typeof order !== "string" || !order) {
		return features;
	}

	const remaining = new Map(features.map((feature) => [feature.id, feature]));
	const ordered: Feature[] = [];

	for (const id of order.split(",")) {
		const feature = remaining.get(id);

		if (feature) {
			ordered.push(feature);
			remaining.delete(id);
		}
	}

	return [...ordered, ...remaining.values()];
}
