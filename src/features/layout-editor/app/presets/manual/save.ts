import type { Preset } from "../snapshot/capture";
import { key } from "./key";

const presetBudget = 8000;

export async function writePresets(
	presets: Preset[],
	area: "sync" | "local" = "sync",
) {
	const storage = browser.storage[area];
	const selected = presets.filter(
		(preset) => Boolean(preset.local) === (area === "local"),
	);

	if (
		area === "sync" &&
		new TextEncoder().encode(JSON.stringify(selected) + key()).length >
			presetBudget
	) {
		throw Error("同期容量を超えました。プリセットを減らしてください");
	}

	await storage.set({ [key()]: selected });
}
