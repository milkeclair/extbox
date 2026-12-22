import { requestPermissions } from "@extension/permission/request";
import { saveSetting } from "@extension/settings/sync/save";
import type { Feature } from "./define";

export async function enableFeature(
	feature: Pick<Feature, "id" | "access">,
	isGranted: boolean,
) {
	// 権限要求にはユーザー操作が必要。ストレージの変更通知まで遅らせると要求できない。
	if (!isGranted) {
		await requestPermissions(feature);
	}

	await saveSetting({ key: feature.id, isEnabled: true });
}
