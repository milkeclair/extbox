import { type Kind, kind } from "./kind";
import type { Candidate } from "./scan";

export interface Media extends Candidate {
	kind: Kind;
	label: string;
}

function label(url: URL, fallback: string) {
	if (url.protocol === "blob:" || url.protocol === "data:") {
		return fallback;
	}

	const name = url.pathname.split("/").at(-1);

	try {
		return !name || /^(video|audio|image|blob)$/i.test(name)
			? fallback
			: decodeURIComponent(name);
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

function parse(item: Pick<Candidate, "url" | "kind">) {
	if (
		!/^(?:blob:)?https?:\/\/|^data:(?:image|audio|video)\//i.test(item.url) ||
		!URL.canParse(item.url)
	) {
		return;
	}

	const parsed = new URL(item.url);

	if (parsed.username || parsed.password) {
		return;
	}

	parsed.hash = "";
	const url = parsed.href;
	const type = kind(url) ?? item.kind;

	if (!item.kind && parsed.pathname === "/favicon.ico") {
		return;
	}

	if (!type) {
		return;
	}

	return { parsed, url, type };
}

export function collect(candidates: Candidate[], pageTitle = "") {
	const results = new Map<string, Media>();

	for (const item of candidates) {
		const match = parse(item);

		if (!match) {
			continue;
		}

		const { url, parsed, type } = match;
		const previous = results.get(url);
		const fallback = pageTitle.trim() || parsed.hostname || "メディア";
		results.set(url, {
			url,
			kind: type,
			label: item.label?.trim() || previous?.label || label(parsed, fallback),
			dimensions: item.dimensions ?? previous?.dimensions,
			duration: Number.isFinite(item.duration)
				? item.duration
				: previous?.duration,
			bytes:
				type === "hls" || type === "dash"
					? undefined
					: (item.bytes ?? previous?.bytes),
			preview: thumbnail(item.preview) ?? previous?.preview,
		});
	}

	return [...results.values()];
}
