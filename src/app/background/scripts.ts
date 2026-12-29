import type { Feature } from "@extension/feature/define";
import { allowedSites } from "@extension/site/sites";
import { features } from "@generated/features";

type Sites = Pick<NonNullable<Feature["access"]>, "matches" | "onDemand">;

async function scriptSites({ id, access }: { id: string; access?: Sites }) {
	return access?.onDemand ? allowedSites(id) : access?.matches;
}

function needsScript(access: Sites | undefined) {
	return access?.onDemand || access?.matches?.length;
}

export async function contentScripts() {
	const usesScripts = features.some(({ access }) => needsScript(access));
	const registered = usesScripts
		? await browser.scripting.getRegisteredContentScripts()
		: [];

	return async (
		{ id, access }: Pick<Feature, "id" | "access">,
		isActive: boolean,
	) => {
		if (!needsScript(access)) {
			return;
		}

		const runAt = access?.runAt ?? "document_idle";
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
				{ id, matches: sites, runAt, js: [`${id}.content.js`] },
			]);

			return;
		}

		const { runAt: previous = "document_idle" } = current;

		if (current.matches?.join() !== sites.join() || previous !== runAt) {
			await browser.scripting.updateContentScripts([
				{ id, matches: sites, runAt },
			]);
		}
	};
}
