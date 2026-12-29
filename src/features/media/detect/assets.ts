import type { Candidate } from "./scan";

export function assets() {
	const success = 200;
	const found: Candidate[] = performance
		.getEntriesByType("resource")
		.map((entry) => ({
			url: entry.name,
			bytes:
				entry instanceof PerformanceResourceTiming &&
				entry.responseStatus === success
					? entry.decodedBodySize || undefined
					: undefined,
		}));

	for (const track of document.querySelectorAll("track")) {
		if (
			track.parentElement instanceof HTMLMediaElement &&
			!track.parentElement.mediaKeys
		) {
			found.push({ url: track.src, kind: "subtitle", label: track.label });
		}
	}

	for (const image of document.images) {
		found.push({
			url: image.currentSrc || image.src,
			kind: "image",
			label: image.title || image.alt,
			dimensions: image.naturalWidth
				? `${image.naturalWidth} × ${image.naturalHeight}`
				: undefined,
		});
	}

	for (const node of document.querySelectorAll("*")) {
		const background = getComputedStyle(node).backgroundImage;

		for (const [, url] of background.matchAll(/url\("([^"]+)"\)/g)) {
			found.push({ url, kind: "image" });
		}
	}

	const image = document.querySelector<HTMLMetaElement>(
		'meta[property="og:image"],meta[name="twitter:image"]',
	);
	const poster =
		navigator.mediaSession?.metadata?.artwork[0]?.src || image?.content;

	return { found, poster };
}
