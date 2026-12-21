import { siteKey } from "./siteKey";

export async function allowedSites(id: string) {
	const key = siteKey(id);
	const saved: unknown = (await browser.storage.local.get(key))[key];

	if (!Array.isArray(saved)) {
		return [];
	}

	const { origins = [] } = await browser.permissions.getAll();

	return saved.filter(
		(value): value is string =>
			typeof value === "string" &&
			/^https?:\/\/[^/*]+\/\*$/.test(value) &&
			origins.includes(value),
	);
}
