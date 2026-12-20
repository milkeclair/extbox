import type { Preferences } from "@core/settings/feature/values";
import { shortcutKey } from "./key";

export async function saveShortcut(
	settings: Preferences,
	key: string,
	value: string,
) {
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
