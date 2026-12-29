import { type Kind, kind } from "./kind";
import type { Candidate } from "./scan";

export interface Media {
	url: string;
	kind: Kind;
	label: string;
	dimensions?: string;
}

function label(url: URL, type: Kind) {
	if (url.protocol === "blob:" || url.protocol === "data:") {
		return type;
	}

	const name = url.pathname.split("/").at(-1);

	try {
		return name ? decodeURIComponent(name) : url.hostname;
	} catch {
		return name || url.hostname;
	}
}

function dimensions(item: Candidate) {
	return item.width && item.height
		? `${item.width} × ${item.height}`
		: undefined;
}

export function collect(candidates: Candidate[]) {
	const results = new Map<string, Media>();

	for (const item of candidates) {
		if (
			!/^(?:blob:)?https?:\/\/|^data:(?:image|audio|video)\//i.test(item.url) ||
			!URL.canParse(item.url)
		) {
			continue;
		}

		const parsed = new URL(item.url);

		if (parsed.username || parsed.password) {
			continue;
		}

		parsed.hash = "";
		const url = parsed.href;
		const type = kind(url) ?? item.kind;

		if (!item.kind && parsed.pathname === "/favicon.ico") {
			continue;
		}

		if (type && (!results.has(url) || item.width)) {
			results.set(url, {
				url,
				kind: type,
				label: label(parsed, type),
				dimensions: dimensions(item),
			});
		}
	}

	return [...results.values()];
}
