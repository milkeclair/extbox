import type { Preferences } from "@extension/settings/feature/values";
import { shortcutPrefix } from "./key";

interface ShortcutUpdate {
	settings: Preferences;
	key: string;
	value: string;
}

export async function saveShortcut({ settings, key, value }: ShortcutUpdate) {
	if (
		value &&
		Object.entries(settings).some(
			([other, shortcut]) =>
				other.startsWith(shortcutPrefix) && other !== key && shortcut === value,
		)
	) {
		throw Error("このキーは別のアクションに割り当て済みです");
	}

	await browser.storage.sync.set({ [key]: value });
}
