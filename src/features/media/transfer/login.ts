export function loginOrigin(
	tab: Pick<browser.tabs.Tab, "url" | "incognito" | "cookieStoreId">,
) {
	if (!tab.url || tab.incognito || tab.cookieStoreId !== "firefox-default") {
		return;
	}

	const url = new URL(tab.url);
	const loopback = ["localhost", "127.0.0.1", "[::1]"];

	if (
		url.protocol === "https:" ||
		(url.protocol === "http:" && loopback.includes(url.hostname))
	) {
		return url.origin;
	}
}
