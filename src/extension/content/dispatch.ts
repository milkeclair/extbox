import { activeTab } from "@extension/content/active";
import { sendToTab } from "./sendToTab";
export async function dispatchPageAction(id: string, action: string) {
	const tab = await activeTab();
	const tabId = tab?.id;

	if (tabId === undefined || !tab?.url?.match(/^https?:/)) {
		throw Error("Webページで実行してください");
	}

	await sendToTab(tabId, { id, action });
}
