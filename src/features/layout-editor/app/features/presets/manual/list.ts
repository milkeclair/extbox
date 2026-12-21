import type { Patch } from "../../arrangement/canvas";
import type { Box } from "../../arrangement/geometry/snapshot";
import { key } from "./key";

export interface Preset {
	name: string;
	pattern: string;
	entries: { selector: string; patch: Omit<Patch, "box"> & Partial<Box> }[];
}

export async function listPresets(isSynced: boolean): Promise<Preset[]> {
	const storage = isSynced ? browser.storage.sync : browser.storage.local;
	const stored = await storage.get(key());
	const presets: unknown = stored[key()];

	return Array.isArray(presets) ? presets : [];
}
