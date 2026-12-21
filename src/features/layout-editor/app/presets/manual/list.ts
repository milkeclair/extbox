import type { Preset } from "../capture";
import { key } from "./key";

export async function listPresets(isSynced: boolean): Promise<Preset[]> {
	const storage = isSynced ? browser.storage.sync : browser.storage.local;
	const stored = await storage.get(key());
	const presets: unknown = stored[key()];

	return Array.isArray(presets) ? presets : [];
}
