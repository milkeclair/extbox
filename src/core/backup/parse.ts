import type { Preferences } from "@core/settings/feature/values";
import { parseSettings } from "@core/settings/parse";
import { parseTheme } from "@core/theme/parse";

export function parseBackup(payload: unknown, defaults: Preferences) {
	if (
		!payload ||
		typeof payload !== "object" ||
		!("version" in payload) ||
		payload.version !== 1 ||
		!("settings" in payload) ||
		!("theme" in payload)
	) {
		throw Error("Extbox の設定ファイルを選択してください");
	}

	return {
		settings: parseSettings(payload.settings, defaults),
		theme: parseTheme(payload.theme),
	};
}
