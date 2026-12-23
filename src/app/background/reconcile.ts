import { registerMenu } from "@extension/menu/register";
import { hasPermissions } from "@extension/permission/has";
import { readEffectiveSettings } from "@extension/settings/effective";
import { applyShortcuts } from "@extension/shortcut/browser/apply";
import { features } from "@generated/features";
import { updateBackground } from "./lifecycle";
import { contentScripts } from "./scripts";

export async function reconcile() {
	const settings = await readEffectiveSettings(features);

	await browser.menus?.removeAll();
	const updateScript = await contentScripts();
	const activeIds = new Set<string>();

	for (const feature of features) {
		try {
			const active =
				settings[feature.id] === true && (await hasPermissions(feature));

			if (active) {
				activeIds.add(feature.id);
			}

			updateBackground(feature, active);

			if (browser.menus && active && settings.menus) {
				registerMenu(feature);
			}

			await updateScript(feature, active);
		} catch (error) {
			console.error(feature.id, error);
		}
	}

	if (browser.commands) {
		await applyShortcuts({ features, activeIds, settings });
	}
}
