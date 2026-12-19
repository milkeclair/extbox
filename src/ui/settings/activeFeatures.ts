import { features } from "../../registry";
import type { SettingsSnapshot } from "./loadSettings";

export function activeFeatures({
	settings,
	grants,
	disabled,
}: SettingsSnapshot) {
	return features.filter(
		({ id }) => settings[id] && grants[id] && !disabled.includes(id),
	);
}
