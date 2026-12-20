import type { Feature } from "@core/feature/define";
import { disabledIds } from "./disabled";

interface DeviceToggle {
	features: Feature[];
	id: string;
	isDisabled: boolean;
}

export async function setLocallyDisabled({
	features,
	id,
	isDisabled,
}: DeviceToggle) {
	const ids = new Set(await disabledIds(features));

	if (isDisabled) {
		ids.add(id);
	} else {
		ids.delete(id);
	}

	await browser.storage.local.set({ disabled: [...ids] });
}
