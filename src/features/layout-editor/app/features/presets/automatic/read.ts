import type { Preset } from "../manual/list";
import { key } from "./key";

export async function readLayout() {
	const id = key();
	const saved: Preset | undefined = (await browser.storage.local.get(id))[id];

	return saved;
}
