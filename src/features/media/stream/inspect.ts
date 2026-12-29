import { sitePattern } from "@extension/site/pattern";
import { mediaUrl } from "../detect/url";
import { variants } from "./dash/variants";
import { playlist } from "./playlist";

export async function inspect(url: string) {
	const access: browser.permissions.Permissions = {
		origins: [sitePattern(mediaUrl(url))],
		permissions: [
			"webRequest",
			"webRequestBlocking",
			"webRequestFilterResponse",
		],
	};

	const allowed = await browser.permissions
		.request(access)
		.catch(() => browser.permissions.contains(access));

	if (!allowed) {
		throw Error("配信元へのアクセスを許可してください");
	}

	const response = await fetch(url, {
		redirect: "error",
		credentials: "omit",
		cache: "no-store",
	});

	if (!response.ok) {
		throw Error("配信情報を取得できません");
	}

	const text = await response.text();
	const choices = text.trimStart().startsWith("#EXTM3U")
		? playlist(url, text)
		: variants(url, text);

	if (!choices.length) {
		throw Error("保存できるトラックがありません");
	}

	return choices;
}
