import { sitePattern } from "@extension/site/pattern";
import { layoutKeys } from "../../../storageKeys";
import type { Layout } from "../../layout/canvas";
import { capturePreset, type Preset } from "../capture";
import { presetId } from "../manual/identity";
import { key } from "./key";

// 自動保存は端末内に限定し、名前付きプリセットの順序と同期先を変えない。
export async function saveLayout(layout: Layout | Preset, valid = () => true) {
	const url = location.href;
	const target = key();
	const pattern = sitePattern(location);
	const sites = (await browser.storage.local.get(layoutKeys.sites))[
		layoutKeys.sites
	];

	if (
		!valid() ||
		location.href !== url ||
		!Array.isArray(sites) ||
		!sites.includes(pattern)
	) {
		return;
	}

	if ("name" in layout) {
		const selection = presetId(layout);

		await browser.storage.local.set({
			[target]: selection ? { selection } : layout,
		});

		return;
	}

	if (!layout.size) {
		await browser.storage.local.remove(target);

		return;
	}

	const preset = capturePreset({
		name: "自動保存",
		pattern: location.pathname,
		layout,
	});

	if (!preset.entries.length) {
		return;
	}

	await browser.storage.local.set({ [target]: preset });
}
