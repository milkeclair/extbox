import type { Feature } from "@core/feature/define";
import { featureCommands } from "@core/shortcut/browser/commands";
import { featureKey } from "./feature/key";

import type { Preferences } from "./feature/values";

export function defaultSettings(registered: Feature[]) {
	const settings: Preferences = { menus: true };

	for (const feature of registered) {
		settings[feature.id] = false;

		for (const { setting, command } of featureCommands(feature)) {
			settings[setting] = command.shortcut ?? "";
		}

		for (const [key, value] of Object.entries(feature.settings ?? {})) {
			settings[featureKey(feature.id, key)] = value;
		}
	}

	return settings;
}
