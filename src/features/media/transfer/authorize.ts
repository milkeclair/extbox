import type { RequestSource } from "../stream/inspect";
import { loginOrigin } from "./login";

export async function authorize({
	url,
	loginTab,
}: Pick<RequestSource, "url" | "loginTab">) {
	if (loginTab === undefined) {
		return;
	}

	const tab = await browser.tabs.get(loginTab).catch(() => undefined);

	if (!tab || loginOrigin(tab) !== new URL(url).origin) {
		throw new DOMException(
			"このタブではログイン状態を利用できません",
			"MediaError",
		);
	}
}
