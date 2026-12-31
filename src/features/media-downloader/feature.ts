import { startTransfers } from "@adapter/media/background";
import { mediaPermissions } from "@adapter/permissions";
import { defineFeature } from "@extension/feature/define";
import { watch } from "./detect/watch";
import { download } from "./save/download";
import { listen } from "./transfer/listen";

export default defineFeature({
	background() {
		const detect = watch();
		const transfers = startTransfers(listen);

		return (isActive: boolean) => {
			detect(isActive);
			transfers(isActive);
		};
	},
	info: {
		previousId: "media",
		name: "メディア保存",
		description: "すべてのタブで動画、画像、音声、字幕を自動検出します。",
		keywords: ["ダウンロード", "画像", "動画", "音声", "字幕"],
	},
	access: {
		origins: ["https://*/*", "http://*/*"],
		permissions: mediaPermissions,
	},
	action: {
		menu: "media",
		popup: false,
		title: "メディアを保存",
		run: (url) => download(url),
	},
});
