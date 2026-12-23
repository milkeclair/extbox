import type { Preset } from "../snapshot/capture";
import { key } from "./key";

export async function removePreset(
	origin: string,
	item: Pick<Preset, "name" | "local">,
) {
	const storage = item.local ? browser.storage.local : browser.storage.sync;
	const id = key(origin);
	const stored: unknown = (await storage.get(id))[id];

	if (!Array.isArray(stored)) {
		return;
	}

	const remaining = stored.filter((entry) => entry?.name !== item.name);

	if (remaining.length) {
		await storage.set({ [id]: remaining });
	} else {
		await storage.remove(id);
	}
}
