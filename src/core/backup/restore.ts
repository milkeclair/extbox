import type { Feature } from "@core/feature/define";
import { defaultSettings } from "@core/settings/defaults";
import { keys } from "@core/settings/keys";
import { parseBackup } from "./parse";

export async function restore(features: Feature[], file: File) {
	const payload: unknown = JSON.parse(await file.text());
	const { settings, theme } = parseBackup(payload, defaultSettings(features));

	if (confirm("同期設定をファイルの内容で置き換えますか？")) {
		await browser.storage.sync.set({ ...settings, [keys.theme]: theme });
	}
}
