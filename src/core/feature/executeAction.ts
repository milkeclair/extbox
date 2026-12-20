import { hasPermissions } from "@core/permissions/hasPermissions";
import { featureValues } from "@core/storage/featureValues";
import { readEffectiveSettings } from "@core/storage/readEffectiveSettings";
import type { Feature } from "./defineFeature";
import { matchesSite } from "./matches";

export async function executeAction(
	feature: Feature,
	url?: string,
	action = feature.action,
) {
	const effectiveSettings = await readEffectiveSettings();

	if (
		!effectiveSettings[feature.id] ||
		!(await hasPermissions(feature)) ||
		!action
	)
		throw Error("設定で機能を有効にしてください");
	if (!url || !/^https?:/.test(url))
		throw Error("Web ページで実行してください");
	if (!matchesSite(feature.matches, url))
		throw Error("対象サイトで実行してください");

	const options = featureValues(
		feature.id,
		feature.settings ?? {},
		effectiveSettings,
	);
	await action.run(url, options);
}
