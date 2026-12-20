import type { Feature } from "@core/feature/define";
import { features } from "@generated/features";

async function registeredScriptIds() {
	if (!features.some((feature) => feature.matches?.length)) {
		return new Set<string>();
	}
	const scripts = await browser.scripting.getRegisteredContentScripts();

	return new Set(scripts.map((script) => script.id));
}

async function updateContentScript(
	{ id, matches }: Feature,
	active: boolean,
	registered: boolean,
) {
	if (!matches?.length || active === registered) {
		return;
	}

	if (active) {
		await browser.scripting.registerContentScripts([
			{ id, matches, js: [`${id}.content.js`] },
		]);
	} else {
		await browser.scripting.unregisterContentScripts({ ids: [id] });
	}
}

export async function contentScripts() {
	const registered = await registeredScriptIds();

	return (feature: Feature, active: boolean) =>
		updateContentScript(feature, active, registered.has(feature.id));
}
