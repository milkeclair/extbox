import type { Feature } from "@extension/feature/define";
import { featureCommands } from "@extension/shortcut/browser/commands";
import { featureKey } from "./feature/key";
import type { Preferences } from "./feature/values";
import { keys } from "./keys";

export function defaultSettings(registered: Feature[]) {
	const settings: Preferences = { menus: true, [keys.order]: "" };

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
