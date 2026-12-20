import { registerMenu } from "@core/menu/register";
import { hasPermissions } from "@core/permission/has";
import { readEffectiveSettings } from "@core/settings/effective";
import { applyShortcuts } from "@core/shortcut/browser/apply";
import { features } from "@generated/features";
import { updateBackground } from "./lifecycle";
import { contentScripts } from "./scripts";

export async function reconcile() {
	const settings = await readEffectiveSettings(features);

	await browser.menus.removeAll();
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

			if (active && settings.menus) {
				registerMenu(feature);
			}

			await updateScript(feature, active);
		} catch (error) {
			console.error(feature.id, error);
		}
	}

	await applyShortcuts({ features, activeIds, settings });
}
