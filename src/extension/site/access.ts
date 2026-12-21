import { siteKey } from "./siteKey";
import { allowedSites } from "./sites";

export async function saveAccess(
	id: string,
	{ pattern, isEnabled }: { pattern: string; isEnabled: boolean },
) {
	const sites = new Set(await allowedSites(id));

	if (isEnabled) {
		sites.add(pattern);
	} else {
		sites.delete(pattern);
	}

	await browser.storage.local.set({ [siteKey(id)]: [...sites] });

	if (isEnabled) {
		return;
	}

	// 同じ権限を使う別の登録スクリプトがあれば保持する。
	const scripts = await browser.scripting.getRegisteredContentScripts();

	if (
		!scripts.some(
			(script) => script.id !== id && script.matches?.includes(pattern),
		)
	) {
		await browser.permissions.remove({ origins: [pattern] });
	}
}
