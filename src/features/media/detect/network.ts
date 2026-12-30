import { kind } from "./kind";
import { fileBytes } from "./length";
import type { Candidate } from "./scan";

export function network(
	response: Pick<
		browser.webRequest._OnHeadersReceivedDetails,
		"url" | "statusCode" | "documentUrl" | "responseHeaders" | "method"
	>,
): Pick<Candidate, "url" | "kind" | "bytes"> | undefined {
	const success = 200;
	const partial = 206;
	const failure = 400;
	const isList = /\.(m3u8|mpd)$/i.test(new URL(response.url).pathname);

	if (
		!response.documentUrl?.match(/^https?:\/\//) ||
		(![success, partial].includes(response.statusCode) &&
			!(isList && response.statusCode >= failure)) ||
		response.method !== "GET"
	) {
		return;
	}

	const headers = new Headers();

	for (const { name, value } of response.responseHeaders ?? []) {
		if (value && /^content-(type|range|length|encoding)$/i.test(name)) {
			headers.set(name, value);
		}
	}

	const type = kind(response.url, headers.get("content-type") ?? "");

	if (type) {
		return {
			url: response.url,
			kind: type,
			bytes: fileBytes(response.statusCode, headers),
		};
	}
}
