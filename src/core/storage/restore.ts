import { parseBackup } from "./parseBackup";

export async function restore(file: File) {
	const data: unknown = JSON.parse(await file.text());
	const { settings, theme } = parseBackup(data);

	if (confirm("同期設定をファイルの内容で置き換えますか？"))
		await browser.storage.sync.set({ ...settings, theme });
}
