import { features } from "../../registry";

export async function getLocallyDisabledIds(): Promise<string[]> {
	const { disabled }: { disabled?: unknown } =
		await browser.storage.local.get("disabled");
	if (!Array.isArray(disabled)) return [];

	return features
		.map((feature) => feature.id)
		.filter((id) => disabled.includes(id));
}

export async function setLocallyDisabled(id: string, disabled: boolean) {
	const ids = new Set(await getLocallyDisabledIds());

	if (disabled) ids.add(id);
	else ids.delete(id);

	await browser.storage.local.set({ disabled: [...ids] });
}
