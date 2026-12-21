import { key } from "./presetKey";
import type { Preset } from "./store";

const presetBudget = 8000;

export async function writePresets(presets: Preset[], isSynced: boolean) {
	const storage = isSynced ? browser.storage.sync : browser.storage.local;

	if (
		isSynced &&
		new TextEncoder().encode(JSON.stringify(presets) + key()).length >
			presetBudget
	) {
		throw Error("同期容量を超えました。プリセットを減らしてください");
	}

	await storage.set({ [key()]: presets });
}
