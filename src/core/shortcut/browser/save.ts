import type { Preferences } from "@core/settings/feature/values";
import { shortcutKey } from "./key";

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
				shortcutKey.matches(other) && other !== key && shortcut === value,
		)
	) {
		throw Error("このキーは別のアクションに割り当て済みです");
	}

	await browser.storage.sync.set({ [key]: value });
}
