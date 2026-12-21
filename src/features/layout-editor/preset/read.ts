import { key } from "./lastKey";
import type { Preset } from "./store";

export async function readLayout() {
	const id = key();
	const saved: Preset | undefined = (await browser.storage.local.get(id))[id];

	return saved;
}
