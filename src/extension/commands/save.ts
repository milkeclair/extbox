import { requestKeys } from "@adapter/commands/request";
import { formatShortcut } from "@contracts/format";
import { parseShortcut } from "@contracts/validate";
import type { Preferences } from "@extension/settings/feature/values";
import { shortcutPrefix } from "./key";

interface ShortcutUpdate {
	settings: Preferences;
	key: string;
	value: readonly string[];
}
export async function saveShortcut({ settings, key, value }: ShortcutUpdate) {
	const shortcut = parseShortcut(value);

	if (!shortcut) {
		throw Error("無効なショートカットです");
	}

	const isMac = navigator.platform.startsWith("Mac");
	const name = formatShortcut(shortcut, isMac);

	if (
		name &&
		Object.entries(settings).some(
			([other, binding]) =>
				other.startsWith(shortcutPrefix) &&
				other !== key &&
				formatShortcut(parseShortcut(binding) ?? [], isMac) === name,
		)
	) {
		throw Error("このキーは別のアクションに割り当て済みです");
	}

	if (name) {
		await requestKeys();
	}

	await browser.storage.sync.set({ [key]: shortcut });
}
