import { hasPermissions } from "../permissions/hasPermissions";
import { readEffectiveSettings } from "../storage/readEffectiveSettings";
import type { Feature } from "./defineFeature";
import { matchesSite } from "./matches";

export async function executeAction(feature: Feature, url?: string) {
	const effectiveSettings = await readEffectiveSettings();

	if (
		!effectiveSettings[feature.id] ||
		!(await hasPermissions(feature)) ||
		!feature.action
	)
		throw Error("設定で機能を有効にしてください");
	if (!url || !/^https?:/.test(url))
		throw Error("Web ページで実行してください");
	if (!matchesSite(feature.matches, url))
		throw Error("対象サイトで実行してください");

	const options = Object.fromEntries(
		Object.keys(feature.settings ?? {}).map((key) => [
			key,
			effectiveSettings[`${feature.id}.${key}`],
		]),
	);

	await feature.action.run(url, options);
}
