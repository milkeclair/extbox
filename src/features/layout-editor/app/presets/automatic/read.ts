import type { Preset } from "../capture";
import { key } from "./key";

export async function readLayout() {
	const id = key();
	const saved: Preset | undefined = (await browser.storage.local.get(id))[id];

	return saved;
}
