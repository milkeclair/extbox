import type { Feature } from "@core/feature/define";
import { shortcutKey } from "./key";

export function featureCommands({ id, action, commands }: Feature) {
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
		setting: shortcutKey.of(name),
	}));
}
