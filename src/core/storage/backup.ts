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

export function parseBackup(data: unknown) {
	if (
		!data ||
		typeof data !== "object" ||
		!("version" in data) ||
		data.version !== 1 ||
		!("settings" in data) ||
		!("theme" in data)
	)
		throw Error("Extbox の設定ファイルを選択してください");

	return { settings: parseSettings(data.settings), theme: theme(data.theme) };
}

export async function restore(file: File) {
	const data: unknown = JSON.parse(await file.text());
	const { settings, theme } = parseBackup(data);

	if (confirm("同期設定をファイルの内容で置き換えますか？"))
		await browser.storage.sync.set({ ...settings, theme });
}
