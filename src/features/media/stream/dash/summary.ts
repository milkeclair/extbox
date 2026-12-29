import { segments } from "./segments";
import { tracks } from "./tracks";

export function dashSummary(url: string, text: string) {
	const { root, period, seconds, audio, videos } = tracks(text);
	const video = videos[0];
	const width =
		video?.rep.getAttribute("width") ?? video?.group?.getAttribute("width");
	const height =
		video?.rep.getAttribute("height") ?? video?.group?.getAttribute("height");
	const rate =
		Number(video?.rep.getAttribute("bandwidth") ?? 0) +
		Number(audio?.rep.getAttribute("bandwidth") ?? 0);

	function sample() {
		if (video?.group) {
			return segments([root, period, video.group, video.rep], { url, seconds });
		}
	}

	return {
		base: url,
		duration: seconds || undefined,
		dimensions: width && height ? `${width} × ${height}` : undefined,
		rate,
		sample,
	};
}
