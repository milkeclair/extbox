export function mediaUrl(path: string, base?: string) {
	const url = new URL(path, base);

	if (
		!["https:", "http:"].includes(url.protocol) ||
		url.username ||
		url.password
	) {
		throw Error("配信元のURLが不正です");
	}

	return url;
}
