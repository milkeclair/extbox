import { combinePresets } from "./combine";
import { key } from "./key";

export async function listPresets(origin = location.origin) {
	const id = key(origin);
	const [shared, local] = await Promise.all([
		browser.storage.sync.get(id),
		browser.storage.local.get(id),
	]);

	return combinePresets(shared[id], local[id]);
}
