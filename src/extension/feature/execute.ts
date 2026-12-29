import { hasPermissions } from "@extension/permission/has";
import { readEffectiveSettings } from "@extension/settings/effective";
import { featureValues } from "@extension/settings/feature/values";
import type { Feature } from "./define";
import { matchesSite } from "./matches";

interface ActionOptions {
	features: Feature[];
	feature: Pick<Feature, "id" | "action" | "access" | "settings">;
	url?: string;
	action?: Feature["action"];
}

export async function executeAction({
	features,
	feature,
	url,
	action = feature.action,
}: ActionOptions) {
	const effectiveSettings = await readEffectiveSettings(features);

	if (
		!effectiveSettings[feature.id] ||
		!(await hasPermissions(feature)) ||
		!action
	) {
		throw Error("設定で機能を有効にしてください");
	}

	const allowed =
		action.menu === "media"
			? /^(?:blob:)?https?:|^data:(?:image|video|audio)\//
			: /^https?:/;

	if (!url || !allowed.test(url)) {
		throw Error("Web ページで実行してください");
	}

	if (!matchesSite(feature.access?.matches, url)) {
		throw Error("対象サイトで実行してください");
	}

	const options = featureValues({
		id: feature.id,
		defaults: feature.settings ?? {},
		saved: effectiveSettings,
	});
	await action.run(url, options);
}
