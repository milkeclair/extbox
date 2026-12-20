import { validateValue } from "@core/settings/validate";
import type { Preferences } from "./values";

export async function updateFeatureSettings<T extends Preferences>(
	id: string,
	defaults: T,
	changes: Partial<NoInfer<T>>,
) {
	// 開いている別の画面で編集された項目を上書きしない。
	const entries = Object.entries(changes).map(([key, value]) => [
		`${id}.${key}`,
		validateValue(defaults, key, value),
	]);

	await browser.storage.sync.set(Object.fromEntries(entries));
}
