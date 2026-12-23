import type { Feature } from "@extension/feature/define";
import { keys } from "@extension/settings/schema/keys";

export async function disabledIds(features: Feature[]): Promise<string[]> {
	const { disabled }: { disabled?: unknown } = await browser.storage.local.get(
		keys.disabled,
	);

	if (!Array.isArray(disabled)) {
		return [];
	}

	return features
		.map((feature) => feature.id)
		.filter((id) => disabled.includes(id));
}
