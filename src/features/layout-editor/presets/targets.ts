import { key } from "../app/presets/manual/key";

async function savedSites() {
	const prefix = key("");
	const keys = await Promise.all([
		browser.storage.local.getKeys(),
		browser.storage.sync.getKeys(),
	]);

	return new Set(
		keys
			.flat()
			.filter((id) => id.startsWith(prefix))
			.map((id) => id.slice(prefix.length))
			.filter((origin) => /^https?:\/\/[^/]+$/.test(origin)),
	);
}

export async function targets() {
	const [tabs, sites] = await Promise.all([
		browser.tabs.query({ currentWindow: true }),
		savedSites(),
	]);
	const open = tabs
		.sort((left, right) => (right.lastAccessed ?? 0) - (left.lastAccessed ?? 0))
		.flatMap(({ id, url, title }) => {
			if (id === undefined || !url || !/^https?:/.test(url)) {
				return [];
			}

			const { origin, host, pathname } = new URL(url);
			sites.delete(origin);

			return [{ tabId: id, url, label: `${host}${pathname} · ${title ?? id}` }];
		});

	const closed = Array.from(sites, (url) => ({
		tabId: undefined,
		url,
		label: `${new URL(url).host}（保存済み）`,
	}));

	return [...open, ...closed];
}
