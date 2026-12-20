import { features } from "../../registry";
import { featureCommands } from "../commands/featureCommands";

import type { Preferences } from "./featureValues";

export function defaultSettings(registered = features) {
	const settings: Preferences = { menus: true };

	for (const feature of registered) {
		settings[feature.id] = false;
		for (const { setting, command } of featureCommands(feature))
			settings[setting] = command.shortcut ?? "";
		for (const [key, value] of Object.entries(feature.settings ?? {}))
			settings[`${feature.id}.${key}`] = value;
	}

	return settings;
}
