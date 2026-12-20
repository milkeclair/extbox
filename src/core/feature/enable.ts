import { requestPermissions } from "@core/permission/request";
import { saveSetting } from "@core/settings/sync/save";
import type { Feature } from "./define";

export async function enableFeature(feature: Feature, granted: boolean) {
	// 権限要求にはユーザー操作が必要。ストレージの変更通知まで遅らせると要求できない。
	if (!granted) {
		await requestPermissions(feature);
	}

	await saveSetting(feature.id, true);
}
