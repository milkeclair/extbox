import { type Kind, kind } from "./kind";
import type { Candidate } from "./scan";

export interface Media {
	url: string;
	kind: Kind;
	label: string;
	dimensions?: string;
	preview?: string;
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

function thumbnail(value?: string) {
	if (!value || !URL.canParse(value)) {
		return;
	}

	const url = new URL(value);

	if (url.username || url.password) {
		return;
	}

	if (/^https?:|^data:image\//i.test(value)) {
		return value;
	}
}

function dimensions(item: Pick<Candidate, "width" | "height">) {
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

		const preview = thumbnail(item.preview);

		if (type && (!results.has(url) || item.width || preview)) {
			results.set(url, {
				url,
				kind: type,
				label: label(parsed, type),
				dimensions: dimensions(item),
				preview,
			});
		}
	}

	return [...results.values()];
}
