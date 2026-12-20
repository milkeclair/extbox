import { requestPermissions } from "@core/permissions/requestPermissions";
import { saveSetting } from "@core/storage/saveSetting";
import type { Feature } from "./defineFeature";

export async function enableFeature(feature: Feature, granted: boolean) {
	// 権限要求にはユーザー操作が必要。ストレージの変更通知まで遅らせると要求できない。
	if (!granted) await requestPermissions(feature);

	await saveSetting(feature.id, true);
}
