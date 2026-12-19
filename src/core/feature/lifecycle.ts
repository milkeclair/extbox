import type { Feature } from "../feature/defineFeature";
import { hasPermissions } from "../permissions";
import { readEffectiveSettings } from "../storage/sync";
import { matchesSite } from "./matches";

export async function executeAction(feature: Feature, url?: string) {
	const state = await readEffectiveSettings();
	if (!state[feature.id] || !(await hasPermissions(feature)) || !feature.action)
		throw Error("設定で機能を有効にしてください");
	if (!url || !/^https?:/.test(url))
		throw Error("Web ページで実行してください");
	if (!matchesSite(feature.matches, url))
		throw Error("対象サイトで実行してください");
	const options = Object.fromEntries(
		Object.keys(feature.settings ?? {}).map((key) => [
			key,
			state[`${feature.id}.${key}`],
		]),
	);
	await feature.action.run(url, options);
}
