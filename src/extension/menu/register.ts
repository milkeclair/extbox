import { menus } from "@adapter/menus";
import type { Feature } from "@extension/feature/define";

export function registerMenu(
	feature: Pick<Feature, "id" | "access" | "action">,
) {
	if (!feature.action || feature.action.menu === false) {
		return;
	}

	menus()?.create({
		id: feature.id,
		title: feature.action.title,
		contexts:
			feature.action.menu === "media"
				? ["image", "audio", "video"]
				: ["page", "link"],
		documentUrlPatterns: feature.access?.matches ?? [
			"http://*/*",
			"https://*/*",
		],
	});
}
