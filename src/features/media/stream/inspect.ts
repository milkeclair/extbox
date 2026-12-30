import { mediaUrl } from "../detect/url";
import type { Observation } from "../diagnostics/reports";
import { choices } from "./choices";
import { fetchMedia } from "./fetch";

export interface RequestSource {
	url: string;
	filename: string;
	manifest?: string;
	loginTab?: number;
	page?: {
		origin: string;
		playback?: Observation;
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
	const manifest = cached ?? (loginOrigin ? undefined : source.manifest);

	if (manifest) {
		return {
			url: path.href,
			loginOrigin,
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
		titles: choices(url, text).map((choice) => choice.title),
	};
}
