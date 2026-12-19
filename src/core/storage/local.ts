import { features } from "../../registry";

export async function getLocallyDisabledIds(): Promise<string[]> {
	const values = await browser.storage.local.get("disabled");
	return features
		.map((feature) => feature.id)
		.filter(
			(id) => Array.isArray(values.disabled) && values.disabled.includes(id),
		);
}

export async function setLocallyDisabled(id: string, disabled: boolean) {
	const ids = new Set(await getLocallyDisabledIds());
	if (disabled) ids.add(id);
	else ids.delete(id);
	await browser.storage.local.set({ disabled: [...ids] });
}
