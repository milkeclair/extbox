import { playbackLists } from "@adapter/media/lists";
import { pageManifest } from "@adapter/media/manifest";
import type { PageContext } from "@contracts/media";
import { mediaUrl } from "../detect/url";
import { choices } from "./choices";
import { fetchMedia } from "./fetch";

export interface RequestSource {
	url: string;
	filename: string;
	manifest?: string;
	loginTab?: number;
	page?: {
		context?: PageContext;
		lists?: ReadonlyMap<string, string>;
	};
}

export async function inspect(
	source: Omit<RequestSource, "filename">,
	signal: AbortSignal,
) {
	const path = mediaUrl(source.url);
	const loginOrigin = source.loginTab === undefined ? undefined : path.origin;

	const cached = source.page?.lists?.get(path.href);
	const known = cached ?? (loginOrigin ? undefined : source.manifest);
	const manifest = known ?? (await pageManifest(path, source.page?.context));

	if (manifest) {
		return {
			url: path.href,
			loginOrigin,
			lists: playbackLists({
				url: path.href,
				manifest,
				lists: source.page?.lists,
			}),
			titles: choices(path.href, manifest).map((choice) => choice.title),
		};
	}

	const response = await fetchMedia(path.href, {
		signal,
		loginOrigin,
		stage: "保存準備用の配信リスト",
	});
	const url = mediaUrl(response.url).href;
	const text = await response.text();

	return {
		url,
		loginOrigin,
		lists: playbackLists({ url, manifest: text, lists: source.page?.lists }),
		titles: choices(url, text).map((choice) => choice.title),
	};
}
