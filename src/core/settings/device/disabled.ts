import type { Feature } from "@core/feature/define";

export async function getLocallyDisabledIds(
	features: Feature[],
): Promise<string[]> {
	const { disabled }: { disabled?: unknown } =
		await browser.storage.local.get("disabled");
	if (!Array.isArray(disabled)) {
		return [];
	}

	return features
		.map((feature) => feature.id)
		.filter((id) => disabled.includes(id));
}
