import { prepare, type Registry } from "./prepare";

export async function restore(registry: Registry, file: File) {
	const payload: unknown = JSON.parse(await file.text());
	const { sync, local } = await prepare(registry, payload);
	const shared = Object.keys(sync).length;
	const device = Object.keys(local).length;

	if (!shared && !device) {
		return "追加するデータはありません";
	}

	if (!confirm("設定をインポートしますか？")) {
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
