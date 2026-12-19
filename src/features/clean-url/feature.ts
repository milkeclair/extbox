import { defineFeature } from "../../core/feature";
export function clean(input: string, stripHash = false) {
	const url = new URL(input);
	if (!["http:", "https:"].includes(url.protocol))
		throw Error("Web ページで実行してください");
	const query = url.search
		.slice(1)
		.split("&")
		.filter((part) => !/^(utm_[^=]*|fbclid|gclid)(=|$)/i.test(part));
	url.search = query.join("&");
	if (stripHash) url.hash = "";
	return url.href;
}
export default defineFeature({
	name: "URL クリーナー",
	description: "広告の計測パラメータを取り除いて新しいタブで開きます。",
	keywords: ["utm", "tracking"],
	settings: { stripHash: "ページ内リンク（# 以降）も削除" },
	action: {
		title: "整形した URL を開く",
		async run(url, options) {
			await browser.tabs.create({ url: clean(url, options.stripHash) });
		},
	},
});
