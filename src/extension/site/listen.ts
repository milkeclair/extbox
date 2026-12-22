import { activateSite } from "./activate";
import { pendingKey } from "./pendingKey";

export function listenApprovals() {
	// 許可済みなら onAdded は来ない。どちらが先でも同じ要求を一度だけ処理する。
	function check(key: string) {
		navigator.locks
			.request("extbox:site", () => activateSite(key))
			.catch(console.error);
	}

	browser.permissions.onAdded.addListener(({ origins }) => {
		for (const pattern of origins ?? []) {
			check(pendingKey(pattern));
		}
	});

	browser.storage.session.onChanged.addListener((changes) => {
		for (const [key, change] of Object.entries(changes)) {
			if (key.startsWith(pendingKey("")) && change.newValue) {
				check(key);
			}
		}
	});
}
