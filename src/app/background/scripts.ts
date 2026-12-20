import type { Feature } from "@core/feature/define";
import { features } from "@generated/features";

async function registeredScriptIds() {
	if (!features.some((feature) => feature.matches?.length)) {
		return new Set<string>();
	}

	const scripts = await browser.scripting.getRegisteredContentScripts();

	return new Set(scripts.map((script) => script.id));
}

interface ScriptOptions {
	feature: Feature;
	isActive: boolean;
	isRegistered: boolean;
}

async function updateContentScript({
	feature: { id, matches },
	isActive,
	isRegistered,
}: ScriptOptions) {
	if (!matches?.length || isActive === isRegistered) {
		return;
	}

	if (isActive) {
		await browser.scripting.registerContentScripts([
			{ id, matches, js: [`${id}.content.js`] },
		]);
	} else {
		await browser.scripting.unregisterContentScripts({ ids: [id] });
	}
}

export async function contentScripts() {
	const registered = await registeredScriptIds();

	return (feature: Feature, isActive: boolean) =>
		updateContentScript({
			feature,
			isActive,
			isRegistered: registered.has(feature.id),
		});
}
