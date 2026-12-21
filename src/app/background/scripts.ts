import type { Feature } from "@extension/feature/define";
import { allowedSites } from "@extension/site/sites";
import { features } from "@generated/features";

async function scriptSites({ id, access }: Pick<Feature, "id" | "access">) {
	return access?.onDemand ? allowedSites(id) : access?.matches;
}

export async function contentScripts() {
	const usesScripts = features.some(
		({ access }) => access?.onDemand || access?.matches?.length,
	);
	const registered = usesScripts
		? await browser.scripting.getRegisteredContentScripts()
		: [];

	return async (
		{ id, access }: Pick<Feature, "id" | "access">,
		isActive: boolean,
	) => {
		const { matches, onDemand } = access ?? {};

		if (!onDemand && !matches?.length) {
			return;
		}

		const current = registered.find((script) => script.id === id);
		const sites = isActive ? await scriptSites({ id, access }) : [];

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
