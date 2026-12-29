import { activeTab } from "@extension/content/active";
import { collect } from "./collect";
import { scan } from "./scan";

export async function page() {
	const tab = await activeTab();

	if (tab?.id === undefined || !tab.url?.match(/^https?:/)) {
		throw Error("Webページを開いてください");
	}

	const [injection] = await browser.scripting.executeScript({
		target: { tabId: tab.id },
		func: scan,
	});

	if (!injection?.result) {
		throw Error("このページのメディアを取得できません");
	}

	return {
		tabId: tab.id,
		items: collect(injection.result).filter(
			(item) => item.kind !== "hls" && item.kind !== "dash",
		),
	};
}
