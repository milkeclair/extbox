import type { Kind } from "./kind";

export interface Candidate {
	url: string;
	kind?: Kind;
	width?: number;
	height?: number;
}

// executeScript は関数を単独でページに渡すため、外側の変数に依存させない。
export function scan() {
	const found: Candidate[] = [];

	const protectedUrls = new Set(
		Array.from(document.querySelectorAll<HTMLMediaElement>("video,audio"))
			.filter((node) => node.mediaKeys)
			.map((node) => node.currentSrc),
	);

	for (const asset of performance.getEntriesByType("resource")) {
		found.push({ url: asset.name });
	}

	for (const image of document.images) {
		found.push({
			url: image.currentSrc || image.src,
			kind: "image",
			width: image.naturalWidth,
			height: image.naturalHeight,
		});
	}

	function inspect(node: HTMLMediaElement) {
		if (node.mediaKeys) {
			return;
		}

		const kind = node instanceof HTMLVideoElement ? "video" : "audio";
		found.push({ url: node.currentSrc || node.src, kind });

		for (const source of node.querySelectorAll("source")) {
			found.push({ url: source.src, kind });
		}

		for (const track of node.querySelectorAll("track")) {
			found.push({ url: track.src, kind: "subtitle" });
		}
	}

	document.querySelectorAll<HTMLMediaElement>("video,audio").forEach(inspect);

	for (const node of document.querySelectorAll("*")) {
		const background = getComputedStyle(node).backgroundImage;

		for (const [, url] of background.matchAll(/url\("([^"]+)"\)/g)) {
			found.push({ url, kind: "image" });
		}
	}

	return found.filter((item) => !protectedUrls.has(item.url));
}
