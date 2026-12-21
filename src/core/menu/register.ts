import type { Feature } from "@core/feature/define";

export function registerMenu(
	feature: Pick<Feature, "id" | "access" | "action">,
) {
	if (!feature.action || feature.action.menu === false) {
		return;
	}

	browser.menus.create({
		id: feature.id,
		title: feature.action.title,
		contexts: ["page", "link"],
		documentUrlPatterns: feature.access?.matches ?? [
			"http://*/*",
			"https://*/*",
		],
	});
}
