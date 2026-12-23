import type { Feature } from "@extension/feature/define";
import { defaultSettings } from "@extension/settings/schema/defaults";
import { keys } from "@extension/settings/schema/keys";
import { parseBackup } from "./parse";

export async function restore(features: Feature[], file: File) {
	const payload: unknown = JSON.parse(await file.text());
	const { settings, theme } = parseBackup(payload, defaultSettings(features));

	if (confirm("同期設定をファイルの内容で置き換えますか？")) {
		await browser.storage.sync.set({ ...settings, [keys.theme]: theme });
	}
}
