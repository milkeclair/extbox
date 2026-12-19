import { features } from "../../registry";

export type Preferences = Record<string, boolean>;

export function defaultSettings() {
	const settings: Preferences = { menus: true };

	for (const feature of features) {
		settings[feature.id] = false;
		for (const key of Object.keys(feature.settings ?? {}))
			settings[`${feature.id}.${key}`] = false;
	}

	return settings;
}
