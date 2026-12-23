import type { Preferences } from "@extension/settings/feature/values";
import { parseSettings } from "@extension/settings/schema/parse";
import { parseTheme } from "@extension/theme/parse";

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
