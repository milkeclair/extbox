import { saveAccess } from "./access";
import { sitePattern } from "./pattern";
import type { SiteRequest } from "./request";

const approvalLifetime = 300_000;

function isPending(value: unknown): value is SiteRequest & { created: number } {
	return (
		!!value &&
		typeof value === "object" &&
		"id" in value &&
		typeof value.id === "string" &&
		"pattern" in value &&
		typeof value.pattern === "string" &&
		"action" in value &&
		typeof value.action === "string" &&
		"tabId" in value &&
		typeof value.tabId === "number" &&
		"created" in value &&
		typeof value.created === "number"
	);
}

export async function activateSite(key: string) {
	const pending: unknown = (await browser.storage.session.get(key))[key];

	if (!isPending(pending)) {
		return;
	}

	if (Date.now() - pending.created > approvalLifetime) {
		await browser.storage.session.remove(key);

		return;
	}

	const { pattern, id, action, tabId } = pending;
	const granted = await browser.permissions.contains({ origins: [pattern] });

	if (!granted) {
		return;
	}

	await saveAccess(id, { pattern, isEnabled: true });
	await browser.storage.session.remove(key);

	const tab = await browser.tabs.get(tabId).catch(() => undefined);

	if (tab?.url && sitePattern(new URL(tab.url)) === pattern) {
		// 初回の編集前はページに受信先がなく、保存する配置もない。
		await browser.tabs
			.sendMessage(tabId, { id, action }, { frameId: 0 })
			.catch(() => undefined);
	}
}
