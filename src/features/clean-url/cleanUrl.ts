export function cleanUrl(input: string, stripHash = false) {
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
