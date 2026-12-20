import type { Feature } from "@core/feature/define";
import { disabledIds } from "./disabled";

export async function setLocallyDisabled(
	features: Feature[],
	id: string,
	disabled: boolean,
) {
	const ids = new Set(await disabledIds(features));

	if (disabled) {
		ids.add(id);
	} else {
		ids.delete(id);
	}

	await browser.storage.local.set({ disabled: [...ids] });
}
