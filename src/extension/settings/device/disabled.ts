import type { Feature } from "@extension/feature/define";
import { keys } from "@extension/settings/schema/keys";
import { normalizeIds } from "@extension/settings/schema/rename";

export async function disabledIds(features: Feature[]): Promise<string[]> {
	const local = await browser.storage.local.get(keys.disabled);
	normalizeIds(features, { local });
	const disabled: unknown = local[keys.disabled];

	if (!Array.isArray(disabled)) {
		return [];
	}

	return features
		.map((feature) => feature.id)
		.filter((id) => disabled.includes(id));
}
