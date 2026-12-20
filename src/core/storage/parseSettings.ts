import { defaultSettings } from "./defaultSettings";

export function parseSettings(input: unknown) {
	if (!input || typeof input !== "object" || Array.isArray(input))
		throw Error("設定ファイルが不正です");

	const settings = defaultSettings();

	for (const [key, value] of Object.entries(input)) {
		if (!Object.hasOwn(settings, key) || typeof value !== "boolean")
			throw Error("不明な設定です");

		settings[key] = value;
	}

	return settings;
}
