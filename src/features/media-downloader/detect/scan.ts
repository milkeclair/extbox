import type { Kind } from "./kind";

export interface Candidate {
	url: string;
	kind?: Kind;
	dimensions?: string;
	duration?: number;
	bytes?: number;
	preview?: { posters: readonly string[]; frame?: string };
	label?: string;
}

// executeScript は関数を単独でページに渡すため、外側の変数に依存させない。
export function scan() {
	const found: Candidate[] = [];
	const protectedUrls: string[] = [];

	function thumbnail(video: HTMLVideoElement) {
		if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
			return;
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
			protectedUrls.push(node.currentSrc);
			continue;
		}

		const video = node instanceof HTMLVideoElement ? node : undefined;
		const kind = video ? "video" : "audio";
		found.push({
			url: node.currentSrc || node.src,
			kind,
			label: node.ariaLabel ?? node.title,
			preview: video && { posters: [video.poster], frame: thumbnail(video) },
			dimensions: video?.videoWidth
				? `${video.videoWidth} × ${video.videoHeight}`
				: undefined,
			duration: node.duration,
		});

		for (const source of node.querySelectorAll("source")) {
			found.push({ url: source.src, kind });
		}
	}

	return { found, protectedUrls, pageTitle: document.title };
}
