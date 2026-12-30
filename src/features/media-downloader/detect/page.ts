import { activeTab } from "@extension/content/active";
import { assets } from "./assets";
import { scan } from "./scan";
import { unavailable } from "./unavailable";

async function blocked(tabId: number, urls: string[]) {
	const blobs = [...new Set(urls.filter((url) => url.startsWith("blob:")))];

	if (!blobs.length) {
		return [];
	}

	const [result] = await browser.scripting.executeScript({
		target: { tabId },
		func: unavailable,
		args: [blobs],
	});

	return result?.result ?? blobs;
}

export async function page() {
	const tab = await activeTab();

	if (tab?.id === undefined || !tab.url?.match(/^https?:/)) {
		throw Error("Webページを開いてください");
	}

	const target = { tabId: tab.id };
	const [[media], [pictures]] = await Promise.all([
		browser.scripting.executeScript({ target, func: scan }),
		browser.scripting.executeScript({ target, func: assets }),
	]);

	if (!media?.result || !pictures?.result) {
		throw Error("このページのメディアを取得できません");
	}

	const { found, protectedUrls, pageTitle } = media.result;
	const items = [...pictures.result.found, ...found];

	return {
		tab: {
			id: tab.id,
			cookieStoreId: tab.cookieStoreId,
			incognito: tab.incognito,
			url: tab.url.split("#")[0],
		},
		protectedUrls,
		items,
		unavailable: await blocked(
			tab.id,
			items.map((item) => item.url),
		),
		pageTitle,
		resources: new Set(pictures.result.resources),
	};
}
