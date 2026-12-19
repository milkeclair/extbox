import { features } from "../../registry";
export async function disabledHere(): Promise<string[]> {
	const values = await browser.storage.local.get("disabled");
	return features
		.map((f) => f.id)
		.filter(
			(id) => Array.isArray(values.disabled) && values.disabled.includes(id),
		);
}
export async function setDisabled(id: string, disabled: boolean) {
	const ids = new Set(await disabledHere());
	if (disabled) ids.add(id);
	else ids.delete(id);
	await browser.storage.local.set({ disabled: [...ids] });
}
