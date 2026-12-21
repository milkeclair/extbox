import type { Preferences } from "@extension/settings/feature/values";
import type { Feature } from "./define";

interface Availability {
	settings: Preferences;
	grants: Record<string, boolean>;
	disabled: string[];
}

export function activeFeatures(
	features: Feature[],
	{ settings, grants, disabled }: Availability,
) {
	return features.filter(
		({ id }) => settings[id] && grants[id] && !disabled.includes(id),
	);
}
