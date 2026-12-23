import { validateValue } from "@extension/settings/schema/validate";
import { featureKey } from "../feature/key";
import type { Preferences } from "../feature/values";

interface SettingsUpdate<T extends Preferences> {
	id: string;
	defaults: T;
	changes: Partial<NoInfer<T>>;
}

export async function updateFeatureSettings<T extends Preferences>({
	id,
	defaults,
	changes,
}: SettingsUpdate<T>) {
	// 開いている別の画面で編集された項目を上書きしない。
	const entries = Object.entries(changes).map(([key, value]) => [
		featureKey(id, key),
		validateValue({ defaults, key, value }),
	]);

	await browser.storage.sync.set(Object.fromEntries(entries));
}
