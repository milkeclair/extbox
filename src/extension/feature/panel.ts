import type { Feature } from "@extension/feature/define";
import {
	featureValues,
	type Preferences,
} from "@extension/settings/feature/values";
import { updateFeatureSettings } from "@extension/settings/sync/updateFeature";

export interface PanelProps {
	disabledHere?: boolean;
	feature: Pick<Feature, "id" | "settings">;
	settings: Preferences;
	run: (task: Promise<unknown>) => void;
}

export function panelSettings<T extends Preferences>(
	feature: { settings: T },
	panel: PanelProps,
) {
	if (panel.feature.settings !== feature.settings) {
		throw Error("このパネルの機能定義を指定してください");
	}

	const { id } = panel.feature;
	const { run } = panel;
	const settings = featureValues({
		id,
		defaults: feature.settings,
		saved: panel.settings,
	});

	function update(changes: Partial<T>) {
		run(updateFeatureSettings({ id, defaults: feature.settings, changes }));
	}

	return { settings, update };
}
