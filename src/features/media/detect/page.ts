import { activeTab } from "@extension/content/active";
import { assets } from "./assets";
import { collect } from "./collect";
import { scan } from "./scan";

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
	const candidates = [...pictures.result, ...found];

	return {
		tabId: tab.id,
		url: tab.url.split("#")[0],
		protectedUrls,
		items: collect(candidates, pageTitle),
	};
}
