import { keys } from "@extension/settings/schema/keys";
import { parseTheme } from "./parse";

export function saveTheme(value: string) {
	return browser.storage.sync.set({ [keys.theme]: parseTheme(value) });
}
