import { defaultSettings } from "./defaultSettings";

export function parseSettings(input: unknown) {
	if (!input || typeof input !== "object" || Array.isArray(input))
		throw Error("設定ファイルが不正です");

	const settings = defaultSettings();

	for (const [key, value] of Object.entries(input)) {
		// 旧版のバックアップに含まれる廃止済みの設定は読み飛ばす。
		if (
			!Object.hasOwn(settings, key) &&
			(key === "clean-url" || key === "clean-url.stripHash")
		)
			continue;

		if (!Object.hasOwn(settings, key) || typeof value !== "boolean")
			throw Error("不明な設定です");

		settings[key] = value;
	}

	return settings;
}
