import { getLocallyDisabledIds } from "./getLocallyDisabledIds";

export async function setLocallyDisabled(id: string, disabled: boolean) {
	const ids = new Set(await getLocallyDisabledIds());

	if (disabled) ids.add(id);
	else ids.delete(id);

	await browser.storage.local.set({ disabled: [...ids] });
}
