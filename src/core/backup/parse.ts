import type { Preferences } from "@core/settings/feature/values";
import { parseSettings } from "@core/settings/parse";
import { parseTheme } from "@core/theme/parse";

export function parseBackup(data: unknown, defaults: Preferences) {
	if (
		!data ||
		typeof data !== "object" ||
		!("version" in data) ||
		data.version !== 1 ||
		!("settings" in data) ||
		!("theme" in data)
	) {
		throw Error("Extbox の設定ファイルを選択してください");
	}

	return {
		settings: parseSettings(data.settings, defaults),
		theme: parseTheme(data.theme),
	};
}
