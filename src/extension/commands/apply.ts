import type { Feature } from "@extension/feature/define";
import type { Preferences } from "@extension/settings/feature/values";
import { featureCommands } from "./commands";

interface ShortcutOptions {
	features: Feature[];
	activeIds: Set<string>;
	settings: Preferences;
	api?: Pick<typeof browser.commands, "getAll" | "update">;
}

export async function applyShortcuts({
	features,
	activeIds,
	settings,
	api = browser.commands,
}: ShortcutOptions) {
	const commands = features.flatMap((feature) =>
		featureCommands(feature).map(({ name, setting }) => ({
			name,
			shortcut: activeIds.has(feature.id) ? settings[setting] : "",
		})),
	);

	if (!commands.length) {
		return;
	}

	const registered = await api.getAll();

	for (const { name, shortcut } of commands) {
		const current = registered.find((command) => command.name === name);

		if (
			typeof shortcut !== "string" ||
			shortcut === (current?.shortcut ?? "")
		) {
			continue;
		}

		try {
			await api.update({ name, shortcut });
		} catch (error) {
			console.error(name, error);
		}
	}
}
