import { normalTab } from "@adapter/media/normalTab";
export function canUseLogin(
	tab: Pick<browser.tabs.Tab, "url" | "incognito" | "cookieStoreId">,
	stream: string,
) {
	if (!tab.url || tab.incognito || !normalTab(tab)) {
		return false;
	}

	const url = new URL(tab.url);
	const loopback = ["localhost", "127.0.0.1", "[::1]"];

	const secure =
		url.protocol === "https:" ||
		(url.protocol === "http:" && loopback.includes(url.hostname));

	return secure && url.origin === new URL(stream).origin;
}
