import { key } from "../app/presets/manual/key";

async function origins(area: "local" | "sync") {
	const storage = browser.storage[area];
	const prefix = key("");
	// Firefox 143 より前はキーだけを列挙できない。
	const keys =
		typeof storage.getKeys === "function"
			? (await storage.getKeys()).filter((id) => id.startsWith(prefix))
			: null;
	const saved = await storage.get(keys);

	return Object.keys(saved)
		.filter(
			(id) =>
				id.startsWith(prefix) && Array.isArray(saved[id]) && saved[id].length,
		)
		.map((id) => id.slice(prefix.length))
		.filter((origin) => /^https?:\/\/[^/]+$/.test(origin));
}

export async function domains() {
	const [local, sync, tabs] = await Promise.all([
		origins("local"),
		origins("sync"),
		browser.tabs.query({ currentWindow: true }),
	]);

	const recent = tabs.sort(
		(left, right) => (right.lastAccessed ?? 0) - (left.lastAccessed ?? 0),
	);
	const sites = Array.from(new Set([...local, ...sync]), (origin) => {
		const tab = recent.find(({ url }) => url?.startsWith(`${origin}/`));

		return {
			origin,
			tabId: tab?.id,
			url: tab?.url ?? origin,
			lastUsed: tab?.lastAccessed ?? 0,
		};
	});

	// 同一ドメインでもプロトコルやポートが異なる保存先は混ぜない。
	sites.sort((left, right) => right.lastUsed - left.lastUsed);

	return Map.groupBy(sites, (site) => new URL(site.origin).hostname);
}
