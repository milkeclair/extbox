import type { Kind } from "./kind";

export interface Candidate {
	url: string;
	kind?: Kind;
	width?: number;
	height?: number;
	preview?: string;
}

// executeScript は関数を単独でページに渡すため、外側の変数に依存させない。
export function scan() {
	const found: Candidate[] = performance
		.getEntriesByType("resource")
		.map(({ name }) => ({ url: name }));
	const protectedUrls = new Set<string>();

	function thumbnail(video: HTMLVideoElement) {
		if (video.poster || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
			return video.poster;
		}

		const canvas = document.createElement("canvas");
		const edge = 240;
		const ratio = edge / Math.max(video.videoWidth, video.videoHeight);
		canvas.width = Math.round(video.videoWidth * ratio);
		canvas.height = Math.round(video.videoHeight * ratio);

		try {
			const context = canvas.getContext("2d");

			if (context) {
				context.drawImage(video, 0, 0, canvas.width, canvas.height);

				return canvas.toDataURL("image/jpeg");
			}
		} catch {
			// 別オリジンの映像はフレームを読み出せない。
			return;
		}
	}

	for (const node of document.querySelectorAll<HTMLMediaElement>(
		"video,audio",
	)) {
		if (node.mediaKeys) {
			protectedUrls.add(node.currentSrc);
			continue;
		}

		const kind = node instanceof HTMLVideoElement ? "video" : "audio";
		const preview =
			node instanceof HTMLVideoElement ? thumbnail(node) : undefined;
		found.push({ url: node.currentSrc || node.src, kind, preview });

		for (const source of node.querySelectorAll("source")) {
			found.push({ url: source.src, kind, preview });
		}

		for (const track of node.querySelectorAll("track")) {
			found.push({ url: track.src, kind: "subtitle" });
		}
	}

	return found.filter((item) => !protectedUrls.has(item.url));
}
