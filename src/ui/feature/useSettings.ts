import { updateFeatureSettings } from "@core/settings/feature/update";
import { featureValues, type Preferences } from "@core/settings/feature/values";
import { useContext } from "react";
import { FeatureContext } from "./Context";

export function useFeatureSettings<T extends Preferences>(feature: {
	settings: T;
}) {
	const context = useContext(FeatureContext);

	if (!context || context.feature.settings !== feature.settings) {
		throw Error("このパネルの機能定義を指定してください");
	}

	const { id } = context.feature;
	const { run } = context;
	const settings = featureValues({
		id,
		defaults: feature.settings,
		saved: context.settings,
	});

	function update(changes: Partial<T>) {
		run(updateFeatureSettings({ id, defaults: feature.settings, changes }));
	}

	return { settings, update };
}
