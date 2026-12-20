import { hasPermissions } from "@core/permission/has";
import { readEffectiveSettings } from "@core/settings/effective";
import { featureValues } from "@core/settings/feature/values";
import type { Feature } from "./define";
import { matchesSite } from "./matches";

export async function executeAction(
	features: Feature[],
	feature: Feature,
	url?: string,
	action = feature.action,
) {
	const effectiveSettings = await readEffectiveSettings(features);

	if (
		!effectiveSettings[feature.id] ||
		!(await hasPermissions(feature)) ||
		!action
	) {
		throw Error("設定で機能を有効にしてください");
	}
	if (!url || !/^https?:/.test(url)) {
		throw Error("Web ページで実行してください");
	}
	if (!matchesSite(feature.matches, url)) {
		throw Error("対象サイトで実行してください");
	}

	const options = featureValues(
		feature.id,
		feature.settings ?? {},
		effectiveSettings,
	);
	await action.run(url, options);
}
