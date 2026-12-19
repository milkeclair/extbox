import { parseTheme } from "./parseTheme";

export function saveTheme(value: string) {
	return browser.storage.sync.set({ theme: parseTheme(value) });
}
