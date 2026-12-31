import type { Menus } from "@contracts/menus";
export function menus(): Menus | undefined {
	return browser.contextMenus;
}
