import { defineFeature } from "../../core/feature/defineFeature";

export function clean(input: string, stripHash = false) {
	const url = new URL(input);
	if (!["http:", "https:"].includes(url.protocol))
		throw Error("Web ページで実行してください");

	// URLSearchParams で削除すると、残す値の %20 まで + に書き換わる。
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
	description: "広告の計測パラメータを取り除いてクリップボードにコピーします。",
	keywords: ["utm", "tracking"],
	permissions: ["clipboardWrite"],
	settings: { stripHash: "ページ内リンク（# 以降）も削除" },
	action: {
		title: "整形した URL をコピー",
		async run(url, options) {
			await navigator.clipboard.writeText(clean(url, options.stripHash));
		},
	},
});
