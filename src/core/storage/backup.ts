import { currentTheme, parseSettings, readSyncedSettings, theme } from "./sync";

export async function backup() {
	const data = {
		version: 1,
		theme: await currentTheme(),
		settings: await readSyncedSettings(),
	};
	const json = JSON.stringify(data, null, 2);
	const file = new Blob([json], { type: "application/json" });

	const link = document.createElement("a");
	link.href = URL.createObjectURL(file);
	link.download = "extbox.json";
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function restore(file: File) {
	const data = JSON.parse(await file.text());
	if (data?.version !== 1)
		throw Error("Extbox の設定ファイルを選択してください");
	const settings = parseSettings(data.settings);
	const selected = theme(data.theme);
	if (confirm("同期設定をファイルの内容で置き換えますか？"))
		await browser.storage.sync.set({ ...settings, theme: selected });
}
