import type { Feature } from "@core/feature/define";
import { requiredPermissions } from "./required";

export async function requestPermissions(feature: Pick<Feature, "access">) {
	const granted = await browser.permissions.request(
		requiredPermissions(feature),
	);

	if (!granted) {
		throw Error("権限が必要です");
	}
}
