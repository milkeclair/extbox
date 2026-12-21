import type { Layout } from "../../arrangement/canvas";
import { layoutKeys } from "../../storageKeys";
import { capturePreset } from "../capture";
import { key } from "./key";

// 自動保存は端末内に限定し、名前付きプリセットの順序と同期先を変えない。
export async function saveLayout(layout: Layout) {
	const pattern = `${location.protocol}//${location.hostname}/*`;
	const sites = (await browser.storage.local.get(layoutKeys.sites))[
		layoutKeys.sites
	];

	if (!Array.isArray(sites) || !sites.includes(pattern)) {
		return;
	}

	if (!layout.size) {
		await browser.storage.local.remove(key());

		return;
	}

	const preset = capturePreset({
		name: "自動保存",
		pattern: location.pathname,
		layout,
	});
	await browser.storage.local.set({ [key()]: preset });
}
