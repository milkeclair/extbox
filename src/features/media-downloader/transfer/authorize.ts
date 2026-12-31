import { getTab } from "@adapter/media/getTab";
import type { RequestSource } from "../stream/inspect";
import { canUseLogin } from "./login";

export async function authorize({
	url,
	loginTab,
}: Pick<RequestSource, "url" | "loginTab">) {
	if (loginTab === undefined) {
		return;
	}

	const tab = await getTab(loginTab).catch(() => undefined);

	if (!tab || !canUseLogin(tab, url)) {
		throw new DOMException(
			"このタブではログイン状態を利用できません",
			"MediaError",
		);
	}
}
