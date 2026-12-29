import { defineFeature } from "@extension/feature/define";
import { watch } from "./detect/watch";
import { download } from "./save/download";

export default defineFeature({
	background: watch,
	info: {
		name: "メディア保存",
		description: "ページ内の画像、動画、音声、字幕を保存します。",
		keywords: ["ダウンロード", "画像", "動画", "音声", "字幕"],
	},
	access: {
		page: true,
		permissions: ["downloads"],
		optional: ["webRequest", "webRequestBlocking", "webRequestFilterResponse"],
	},
	action: {
		menu: "media",
		popup: false,
		title: "メディアを保存",
		run: (url) => download(url),
	},
});
