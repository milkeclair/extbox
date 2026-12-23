import type { Preset } from "../snapshot/capture";

// 既存の名前付き配置には ID がなく、保存先ごとに名前が一意だった。
export function presetId(preset: Pick<Preset, "id" | "name" | "local">) {
	if (!preset.id && !preset.local && preset.name === "自動保存") {
		return;
	}

	const source = preset.local ? "local" : "sync";

	return `${source}:${preset.id ?? `name:${preset.name}`}`;
}
