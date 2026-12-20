import { layoutKeys } from "../keys";
import type { Layout } from "../layout/canvas";
import { type Preset, store } from "./store";

// 自動保存は端末内に限定し、名前付きプリセットの順序と同期先を変えない。
function key() {
	return layoutKeys.last(location.origin, location.pathname);
}

async function save(layout: Layout) {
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

	const preset = store.capture({
		name: "自動保存",
		pattern: location.pathname,
		layout,
	});
	await browser.storage.local.set({ [key()]: preset });
}

async function read() {
	const id = key();
	const saved: Preset | undefined = (await browser.storage.local.get(id))[id];

	return saved;
}

export const automatic = { save, read };
