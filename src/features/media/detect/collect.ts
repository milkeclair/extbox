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

function previews(sources: Candidate["preview"][]) {
	const posters = sources
		.flatMap((source) => source?.posters ?? [])
		.filter((value) => thumbnail(value));
	const frame = sources.find((source) => source?.frame)?.frame;

	if (posters.length || frame) {
		return { posters: [...new Set(posters)], frame };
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

interface Publication {
	title: string;
	posters?: string[];
}

function present(items: Media[], publication?: Publication) {
	const streams = items.filter(({ kind }) => kind === "hls" || kind === "dash");
	const players = items.filter(
		(item) => item.kind === "video" && item.url.startsWith("blob:"),
	);
	const player =
		players.length === 1 && streams.length === 1 ? players[0] : undefined;

	for (const stream of streams) {
		const name = label(new URL(stream.url), publication?.title || "メディア");
		const title = publication?.title || player?.label;

		if (title && (stream.label === name || streams.length === 1)) {
			stream.label = streams.length === 1 ? title : `${title} - ${name}`;
		}

		if (streams.length === 1) {
			stream.preview = previews([
				stream.preview,
				player?.preview,
				{ posters: publication?.posters ?? [] },
			]);
		}

		stream.dimensions ??= player?.dimensions;
		stream.duration ??= player?.duration;
	}

	return items;
}

export function collect(candidates: Candidate[], publication?: Publication) {
	const results = new Map<string, Media>();

	for (const item of candidates) {
		const match = parse(item);

		if (!match) {
			continue;
		}

		const { url, parsed, type } = match;
		const previous = results.get(url);
		const fallback = publication?.title.trim() || parsed.hostname || "メディア";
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
			preview: item.preview
				? previews([item.preview, previous?.preview])
				: previous?.preview,
		});
	}

	return present([...results.values()], publication);
}
