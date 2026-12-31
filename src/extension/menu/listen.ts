import { menus } from "@adapter/menus";
import type { Feature } from "@extension/feature/define";
import { executeAction } from "@extension/feature/execute";

export function listenMenus(features: Feature[]) {
	menus()?.onClicked.addListener((info) => {
		const feature = features.find((feature) => feature.id === info.menuItemId);

		if (feature) {
			executeAction({
				features,
				feature,
				url:
					feature.action?.menu === "media"
						? info.srcUrl
						: (info.linkUrl ?? info.pageUrl),
			}).catch(console.error);
		}
	});
}
