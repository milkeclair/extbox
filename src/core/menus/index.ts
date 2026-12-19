import { features } from "../../registry";
import type { Feature } from "../feature/defineFeature";
import { executeAction } from "../feature/lifecycle";

export function listenMenus() {
	browser.menus.onClicked.addListener((info) => {
		const feature = features.find((feature) => feature.id === info.menuItemId);
		if (feature)
			executeAction(feature, info.linkUrl ?? info.pageUrl).catch(console.error);
	});
}

export function registerMenu(feature: Feature) {
	if (!feature.action || feature.action.menu === false) return;
	browser.menus.create({
		id: feature.id,
		title: feature.action.title,
		contexts: ["page", "link"],
		documentUrlPatterns: feature.matches ?? ["http://*/*", "https://*/*"],
	});
}
