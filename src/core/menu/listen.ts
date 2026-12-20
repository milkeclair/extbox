import type { Feature } from "@core/feature/define";
import { executeAction } from "@core/feature/execute";

export function listenMenus(features: Feature[]) {
	browser.menus.onClicked.addListener((info) => {
		const feature = features.find((feature) => feature.id === info.menuItemId);

		if (feature) {
			executeAction({
				features,
				feature,
				url: info.linkUrl ?? info.pageUrl,
			}).catch(console.error);
		}
	});
}
