import { currentTheme, parse, synced, theme } from "./sync";
export async function backup() {
	const a = document.createElement("a");
	a.href = URL.createObjectURL(
		new Blob(
			[
				JSON.stringify(
					{ version: 1, theme: await currentTheme(), settings: await synced() },
					null,
					2,
				),
			],
			{ type: "application/json" },
		),
	);
	a.download = "extbox.json";
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export async function restore(file: File) {
	const data = JSON.parse(await file.text());
	if (data?.version !== 1)
		throw Error("Extbox の設定ファイルを選択してください");
	const settings = parse(data.settings);
	const selected = theme(data.theme);
	if (confirm("同期設定をファイルの内容で置き換えますか？"))
		await browser.storage.sync.set({ ...settings, theme: selected });
}
