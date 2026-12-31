import { siteKey } from "./siteKey";

export async function allowedSites(id: string) {
	const key = siteKey(id);
	const saved: unknown = (await browser.storage.local.get(key))[key];

	if (!Array.isArray(saved)) {
		return [];
	}

	const sites = saved.filter(
		(value): value is string =>
			typeof value === "string" && /^https?:\/\/[^/*]+\/\*$/.test(value),
	);
	const granted = await Promise.all(
		sites.map((site) => browser.permissions.contains({ origins: [site] })),
	);

	return sites.filter((_site, index) => granted[index]);
}
