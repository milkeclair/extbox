import { mediaUrl } from "../detect/url";
import { variants } from "./dash/variants";
import { fetchMedia } from "./fetch";
import { playlist } from "./playlist";

export async function inspect(path: string, signal: AbortSignal) {
	const response = await fetchMedia(path, signal);
	const url = mediaUrl(response.url).href;
	const text = await response.text();
	const choices = text.trimStart().startsWith("#EXTM3U")
		? playlist(url, text)
		: variants(url, text);

	if (!choices.length) {
		throw Error("保存できるトラックがありません");
	}

	return { url, choices };
}
