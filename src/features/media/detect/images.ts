import type { Candidate } from "./scan";

export function images() {
	const found: Candidate[] = [];

	for (const image of document.images) {
		found.push({
			url: image.currentSrc || image.src,
			kind: "image",
			width: image.naturalWidth,
			height: image.naturalHeight,
		});
	}

	for (const node of document.querySelectorAll("*")) {
		const background = getComputedStyle(node).backgroundImage;

		for (const [, url] of background.matchAll(/url\("([^"]+)"\)/g)) {
			found.push({ url, kind: "image" });
		}
	}

	return found;
}
