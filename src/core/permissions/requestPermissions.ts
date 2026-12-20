import type { Feature } from "@core/feature/defineFeature";
import { requiredPermissions } from "./requiredPermissions";

export async function requestPermissions(feature: Feature) {
	const granted = await browser.permissions.request(
		requiredPermissions(feature),
	);

	if (!granted) throw Error("権限が必要です");
}
