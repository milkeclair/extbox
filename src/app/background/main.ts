import { menus } from "@adapter/menus";
import { scheduleUpdates } from "@adapter/updates";
import { shortcutPrefix } from "@extension/commands/key";
import { listenMenus } from "@extension/menu/listen";
import { listenApprovals } from "@extension/site/listen";
import { features } from "@generated/features";
import { listenCommands } from "./commands";
import { reconcile } from "./reconcile";

// 設定変更と権限変更が続いても、メニューの削除と再登録が重ならないようにする。
function refresh() {
	navigator.locks.request("extbox:refresh", reconcile).catch(console.error);
}

scheduleUpdates();
listenApprovals();

if (menus()) {
	listenMenus(features);
}

listenCommands(features);

// テキストの入力ごとにメニューとスクリプトを登録し直さない。
browser.storage.sync.onChanged.addListener((changes) => {
	if (
		Object.keys(changes).some(
			(key) =>
				key === "menus" ||
				key.startsWith(shortcutPrefix) ||
				features.some(({ id, info }) => id === key || info.previousId === key),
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
