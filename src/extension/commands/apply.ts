import { apply } from "@adapter/commands/apply";
import { formatShortcut } from "@contracts/format";
import { parseShortcut } from "@contracts/validate";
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
	api,
}: ShortcutOptions) {
	const bindings = features.flatMap((feature) =>
		featureCommands(feature).map(({ name, setting }) => ({
			name,
			shortcut:
				parseShortcut(activeIds.has(feature.id) ? settings[setting] : []) ?? [],
		})),
	);

	const used = new Set<string>();
	const isMac = globalThis.navigator?.platform?.startsWith("Mac") ?? false;

	for (const binding of bindings) {
		const name = formatShortcut(binding.shortcut, isMac);

		if (used.has(name)) {
			binding.shortcut = [];
		}

		used.add(name);
	}

	await apply(bindings, api);
}
