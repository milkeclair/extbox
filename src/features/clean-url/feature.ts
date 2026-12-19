import { defineFeature } from "../../core/feature/defineFeature";
import { cleanUrl } from "./cleanUrl";

export default defineFeature({
	name: "URL クリーナー",
	description: "広告の計測パラメータを取り除いてクリップボードにコピーします。",
	keywords: ["utm", "tracking"],
	permissions: ["clipboardWrite"],
	settings: { stripHash: "ページ内リンク（# 以降）も削除" },
	action: {
		title: "整形した URL をコピー",
		async run(url, options) {
			await navigator.clipboard.writeText(cleanUrl(url, options.stripHash));
		},
	},
});
