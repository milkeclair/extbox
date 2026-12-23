import type { Preset } from "../snapshot/capture";

export function combinePresets(shared: unknown, local: unknown): Preset[] {
	const synced: Preset[] = Array.isArray(shared) ? shared : [];
	const device: Preset[] = Array.isArray(local) ? local : [];

	// 過去に端末内だけに保存した配置は、明示的に保存し直すまで共有しない。
	return [
		...synced,
		...device.map((preset) => ({ ...preset, local: true as const })),
	];
}
