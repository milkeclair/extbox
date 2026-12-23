import { listenMenus } from "@extension/menu/listen";
import { shortcutPrefix } from "@extension/shortcut/browser/key";
import { listenApprovals } from "@extension/site/listen";
import { features } from "@generated/features";
import { listenCommands } from "./commands";
import { reconcile } from "./reconcile";

// 設定変更と権限変更が続いても、メニューの削除と再登録が重ならないようにする。
function refresh() {
	navigator.locks.request("extbox:refresh", reconcile).catch(console.error);
}

listenApprovals();

if (browser.menus) {
	listenMenus(features);
}

if (browser.commands) {
	listenCommands(features);
}

// テキストの入力ごとにメニューとスクリプトを登録し直さない。
browser.storage.sync.onChanged.addListener((changes) => {
	if (
		Object.keys(changes).some(
			(key) =>
				key === "menus" ||
				key.startsWith(shortcutPrefix) ||
				features.some(({ id }) => id === key),
		)
	) {
		refresh();
	}
});
browser.storage.local.onChanged.addListener(refresh);
browser.permissions.onAdded.addListener(refresh);
browser.permissions.onRemoved.addListener(refresh);
browser.runtime.onInstalled.addListener(refresh);
browser.runtime.onStartup.addListener(refresh);

refresh();
