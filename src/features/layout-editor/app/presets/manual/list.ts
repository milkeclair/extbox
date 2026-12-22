import type { Preset } from "../capture";
import { key } from "./key";

async function read(area: "sync" | "local", id: string): Promise<Preset[]> {
	const stored: unknown = (await browser.storage[area].get(id))[id];

	return Array.isArray(stored) ? stored : [];
}

export async function listPresets(origin = location.origin): Promise<Preset[]> {
	const id = key(origin);
	const [shared, local] = await Promise.all([
		read("sync", id),
		read("local", id),
	]);

	// 過去に端末内だけに保存した配置は、明示的に保存し直すまで共有しない。
	return [
		...shared,
		...local.map((preset) => ({ ...preset, local: true as const })),
	];
}
