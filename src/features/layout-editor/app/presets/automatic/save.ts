import { sitePattern } from "@extension/site/pattern";
import { layoutKeys } from "../../../storage/storageKeys";
import type { Layout } from "../../layout/render/canvas";
import { presetId } from "../manual/identity";
import { capturePreset, type Preset } from "../snapshot/capture";
import { key } from "./key";
import { type Selection, scopeKey } from "./scopes";

// 自動保存は端末内に限定し、名前付きプリセットの順序と同期先を変えない。
export async function saveLayout(layout: Layout | Preset, valid = () => true) {
	const url = location.href;
	const target = key();
	const scopes = scopeKey();
	const local = await browser.storage.local.get([layoutKeys.sites, scopes]);
	const sites = local[layoutKeys.sites];

	if (
		!valid() ||
		location.href !== url ||
		!Array.isArray(sites) ||
		!sites.includes(sitePattern(location))
	) {
		return;
	}

	if (!("name" in layout) && !layout.size) {
		await browser.storage.local.remove(target);

		return;
	}

	const preset =
		"name" in layout
			? layout
			: capturePreset({
					name: "自動保存",
					pattern: location.pathname,
					layout,
				});
	const selection = presetId(preset);
	const history: Selection[] = local[scopes] ?? [];
	const revision = history[0]?.revision ?? 0;

	// 個別編集は直前の選択番号を記録し、後から選んだ範囲だけがそれを上書きする。
	if (!selection) {
		await browser.storage.local.set({ [target]: { preset, revision } });

		return preset;
	}

	const latest = { selection, pattern: preset.pattern, revision: revision + 1 };
	const others = history.filter(
		(item) => item.pattern !== preset.pattern && item.selection !== selection,
	);
	await browser.storage.local.set({ [scopes]: [latest, ...others] });
}
