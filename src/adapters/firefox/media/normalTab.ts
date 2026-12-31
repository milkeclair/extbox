export function normalTab(tab: Pick<browser.tabs.Tab, "cookieStoreId">) {
	return tab.cookieStoreId === "firefox-default";
}
