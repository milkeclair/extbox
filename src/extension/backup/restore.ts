import { prepare, type Registry } from "./prepare";

export async function restore(registry: Registry, file: File) {
	const payload: unknown = JSON.parse(await file.text());
	const { sync, local } = await prepare(registry, payload);
	const shared = Object.keys(sync).length;
	const device = Object.keys(local).length;

	if (!shared && !device) {
		return "追加するデータはありません";
	}

	const prompt = `同期データ ${shared} 項目と端末データ ${device} 項目を取り込みます。\n既存の設定は更新し、同名または同じIDのプリセットは残します。同期データは他の端末にも反映されます。\nインポートしますか？`;

	if (!confirm(prompt)) {
		return "";
	}

	if (shared) {
		await browser.storage.sync.set(sync);
	}

	if (device) {
		try {
			await browser.storage.local.set(local);
		} catch (error) {
			if (shared) {
				throw Error(
					"同期データの取り込みは完了しましたが、端末データを保存できませんでした",
				);
			}

			throw error;
		}
	}

	return "インポートしました";
}
