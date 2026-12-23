import type { Preferences } from "../feature/values";
import { validateValue } from "./validate";

export function parseSettings(input: unknown, defaults: Preferences) {
	if (!input || typeof input !== "object" || Array.isArray(input)) {
		throw Error("設定ファイルが不正です");
	}

	const settings = { ...defaults };

	for (const [key, value] of Object.entries(input)) {
		settings[key] = validateValue({ defaults, key, value });
	}

	return settings;
}
