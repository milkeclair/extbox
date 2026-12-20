import type { Feature } from "@core/feature/define";

export function registerMenu(feature: Feature) {
	if (!feature.action || feature.action.menu === false) {
		return;
	}

	browser.menus.create({
		id: feature.id,
		title: feature.action.title,
		contexts: ["page", "link"],
		documentUrlPatterns: feature.matches ?? ["http://*/*", "https://*/*"],
	});
}
