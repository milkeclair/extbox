import { mediaUrl } from "../detect/url";
import type { Observation } from "../diagnostics/reports";
import { choices } from "./choices";
import { fetchMedia } from "./fetch";
import type { PageContext } from "./pagePart";
import { playlistReport } from "./playlistReport";

interface PlaybackPage {
	origin: string;
	playback?: Observation;
	lists?: ReadonlyMap<string, string>;
	observed?: ReadonlySet<string>;
	context?: PageContext;
}

export interface RequestSource {
	url: string;
	filename: string;
	manifest?: string;
	loginTab?: number;
	page?: PlaybackPage;
}

export async function inspect(
	source: Omit<RequestSource, "filename">,
	signal: AbortSignal,
) {
	const path = mediaUrl(source.url);
	const loginOrigin = source.loginTab === undefined ? undefined : path.origin;

	const cached = source.page?.lists?.get(path.href);
	const manifest = cached ?? (loginOrigin ? undefined : source.manifest);

	function describe(url: string, text: string) {
		const tracks = choices(url, text);
		const entry =
			!cached && text.trimStart().startsWith("#EXTM3U")
				? playlistReport(
						{ url, selection: source.page ?? {} },
						{ path: url, master: tracks[0].master, reused: new Set() },
					)
				: undefined;

		return {
			url,
			loginOrigin,
			entry,
			titles: tracks.map((choice) => choice.title),
		};
	}

	if (manifest) {
		return describe(path.href, manifest);
	}

	const response = await fetchMedia(path.href, {
		signal,
		loginOrigin,
		stage: "保存準備用の配信リスト",
	});
	const url = mediaUrl(response.url).href;

	return describe(url, await response.text());
}
