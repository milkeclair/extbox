import { executeAction } from "@core/feature/executeAction";
import { features } from "@generated/features";

export function listenMenus() {
	browser.menus.onClicked.addListener((info) => {
		const feature = features.find((feature) => feature.id === info.menuItemId);
		if (feature)
			executeAction(feature, info.linkUrl ?? info.pageUrl).catch(console.error);
	});
}
