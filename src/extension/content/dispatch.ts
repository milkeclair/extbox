import { activeTab } from "@extension/content/active";
export async function dispatchPageAction(id: string, action: string) {
	const tab = await activeTab();
	const tabId = tab?.id;

	if (tabId === undefined || !tab?.url?.match(/^https?:/)) {
		throw Error("Webページで実行してください");
	}

	// 初回の操作だけ activeTab で注入する。自動復元済みのタブでも同じエディターを使う。
	const send = () =>
		browser.tabs.sendMessage(tabId, { id, action }, { frameId: 0 });
	try {
		if ((await send()) === true) {
			return;
		}
	} catch {
		// 未注入のタブには受信先がない。
	}
	await browser.scripting.executeScript({
		target: { tabId },
		files: [`${id}.content.js`],
	});

	if ((await send()) !== true) {
		throw Error("ページを再読み込みしてください");
	}
}
