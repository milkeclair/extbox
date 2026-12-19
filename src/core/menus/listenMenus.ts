import { features } from "../../registry";
import { executeAction } from "../feature/executeAction";

export function listenMenus() {
	browser.menus.onClicked.addListener((info) => {
		const feature = features.find((feature) => feature.id === info.menuItemId);
		if (feature)
			executeAction(feature, info.linkUrl ?? info.pageUrl).catch(console.error);
	});
}
