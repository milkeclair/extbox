import { parseShortcut } from "@contracts/validate";
import { shortcutPrefix } from "@extension/commands/key";
import type { Preferences } from "../feature/values";

interface Validation {
	defaults: Preferences;
	key: string;
	value: unknown;
}

export function validateValue({ defaults, key, value }: Validation) {
	if (!Object.hasOwn(defaults, key)) {
		throw Error("不明な設定です");
	}

	if (key.startsWith(shortcutPrefix)) {
		const shortcut = parseShortcut(value);

		if (!shortcut) {
			throw Error("無効なショートカットです");
		}

		return shortcut;
	}

	if (
		typeof value === typeof defaults[key] &&
		(typeof value === "string" ||
			typeof value === "boolean" ||
			(typeof value === "number" && Number.isFinite(value)))
	) {
		return value;
	}

	throw Error("設定値の形式が不正です");
}
