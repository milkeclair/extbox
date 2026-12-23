import type { Feature } from "@extension/feature/define";
import { shortcutPrefix } from "./key";

export function featureCommands({
	id,
	action,
	commands,
}: Pick<Feature, "id" | "action" | "commands">) {
	const entries = Object.entries(commands ?? {}).map(([key, command]) => ({
		name: `${id}.${key}`,
		command,
	}));

	if (action?.command) {
		entries.unshift({ name: id, command: action });
	}

	return entries.map(({ name, command }) => ({
		name,
		command,
		setting: shortcutPrefix + name,
	}));
}
