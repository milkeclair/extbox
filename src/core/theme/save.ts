import { keys } from "@core/settings/keys";
import { parseTheme } from "./parse";

export function saveTheme(value: string) {
	return browser.storage.sync.set({ [keys.theme]: parseTheme(value) });
}
