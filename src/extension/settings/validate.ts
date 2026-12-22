import { shortcutPrefix } from "@extension/shortcut/browser/key";
import { isShortcut } from "@extension/shortcut/validate";
import type { Preferences } from "./feature/values";

interface Validation {
	defaults: Preferences;
	key: string;
	value: unknown;
}

export function validateValue({ defaults, key, value }: Validation) {
	if (!Object.hasOwn(defaults, key)) {
		throw Error("不明な設定です");
	}

	if (
		key.startsWith(shortcutPrefix) &&
		typeof value === "string" &&
		!isShortcut(value)
	) {
		throw Error("無効なショートカットです");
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
