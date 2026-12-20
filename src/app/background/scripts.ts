import type { Feature } from "@core/feature/define";
import { allowedSites } from "@core/page/sites";
import { features } from "@generated/features";

export async function contentScripts() {
	const usesScripts = features.some(
		(feature) => feature.onDemand || feature.matches?.length,
	);
	const registered = usesScripts
		? await browser.scripting.getRegisteredContentScripts()
		: [];

	return async ({ id, matches, onDemand }: Feature, active: boolean) => {
		if (!onDemand && !matches?.length) {
			return;
		}
		const current = registered.find((script) => script.id === id);
		const sites = active ? (onDemand ? await allowedSites(id) : matches) : [];

		if (!sites?.length) {
			if (current) {
				await browser.scripting.unregisterContentScripts({ ids: [id] });
			}
			return;
		}

		if (!current) {
			await browser.scripting.registerContentScripts([
				{ id, matches: sites, js: [`${id}.content.js`] },
			]);
		} else if (current.matches?.join() !== sites.join()) {
			await browser.scripting.updateContentScripts([{ id, matches: sites }]);
		}
	};
}
