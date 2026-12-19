import { features } from "../../registry";
import type { Feature } from "../feature/defineFeature";
import { execute } from "../feature/lifecycle";
export function listenMenus() {
	browser.menus.onClicked.addListener((info) => {
		const f = features.find((f) => f.id === info.menuItemId);
		if (f) execute(f, info.linkUrl ?? info.pageUrl).catch(console.error);
	});
}
export function registerMenu(f: Feature) {
	if (!f.action || f.action.menu === false) return;
	browser.menus.create({
		id: f.id,
		title: f.action.title,
		contexts: ["page", "link"],
		documentUrlPatterns: f.matches ?? ["http://*/*", "https://*/*"],
	});
}
