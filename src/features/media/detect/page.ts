import { activeTab } from "@extension/content/active";
import { collect } from "./collect";
import { images } from "./images";
import { scan } from "./scan";

export async function page() {
	const tab = await activeTab();

	if (tab?.id === undefined || !tab.url?.match(/^https?:/)) {
		throw Error("Webページを開いてください");
	}

	const target = { tabId: tab.id };
	const [[media], [pictures]] = await Promise.all([
		browser.scripting.executeScript({ target, func: scan }),
		browser.scripting.executeScript({ target, func: images }),
	]);

	if (!media?.result || !pictures?.result) {
		throw Error("このページのメディアを取得できません");
	}

	return {
		tabId: tab.id,
		origin: new URL(tab.url).origin,
		items: collect([...media.result, ...pictures.result]),
	};
}
