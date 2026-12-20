import { features } from "@generated/features";
import type { SettingsSnapshot } from "@ui/hooks/useSettings";

export function activeFeatures({
	settings,
	grants,
	disabled,
}: SettingsSnapshot) {
	return features.filter(
		({ id }) => settings[id] && grants[id] && !disabled.includes(id),
	);
}
