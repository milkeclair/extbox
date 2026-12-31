import { shortcutSites } from "./origins";
export async function requestKeys() {
	if (
		!(await browser.permissions.request({
			origins: shortcutSites,
		}))
	) {
		throw Error("ページでのショートカットにはサイトへのアクセスが必要です");
	}
}
