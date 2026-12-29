import { permissions } from "./permissions";
import { sessionKey } from "./session";

export async function start(tabId: number, origin: string) {
	const key = sessionKey(tabId);
	const access = permissions(origin);
	// 許可ダイアログでポップアップが閉じてもバックグラウンドが開始できるようにする。
	const pending = browser.storage.session.set({
		[key]: { tabId, origin, created: Date.now() },
	});
	const granted = await browser.permissions
		.request(access)
		.catch(() => browser.permissions.contains(access));
	await pending;

	if (!granted) {
		await browser.storage.session.remove(key);
		throw Error("対象サイトへのアクセスが必要です");
	}
}
