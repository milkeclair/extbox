import { parseTheme } from "./parse";

export function saveTheme(value: string) {
	return browser.storage.sync.set({ theme: parseTheme(value) });
}
