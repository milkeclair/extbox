import { useContext } from "react";
import {
	featureValues,
	type Preferences,
} from "../../core/storage/featureValues";
import { updateFeatureSettings } from "../../core/storage/updateFeatureSettings";
import { FeatureContext } from "../settings/FeatureContext";

export function useFeatureSettings<T extends Preferences>(feature: {
	settings: T;
}) {
	const context = useContext(FeatureContext);
	if (!context || context.feature.settings !== feature.settings)
		throw Error("このパネルの機能定義を指定してください");

	const { id } = context.feature;
	const { run } = context;
	const settings = featureValues(id, feature.settings, context.settings);

	function update(changes: Partial<T>) {
		run(updateFeatureSettings(id, feature.settings, changes));
	}

	return { settings, update };
}
