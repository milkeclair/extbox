import { mediaUrl } from "../detect/url";
import { checkPlaylist } from "./check";
import { dashSummary } from "./dash/summary";
import { frame } from "./frame";
import { renditions } from "./quality/renditions";
import { type PreviewRequest, readPreview } from "./read";

const bitsPerByte = 8;
const timeoutMs = 9000;

function elapsed(text: string) {
	if (!text.includes("#EXT-X-ENDLIST")) {
		return;
	}

	const parts = [...text.matchAll(/^#EXTINF:([\d.]+)/gm)];

	const seconds = parts.reduce((sum, part) => sum + Number(part[1]), 0);

	return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

async function describe(text: string, request: PreviewRequest) {
	if (!text.trimStart().startsWith("#EXTM3U")) {
		return dashSummary(request.base, text);
	}

	checkPlaylist(text);
	const [choice] = renditions(text.trim().split(/\r?\n/));

	if (!choice) {
		return {
			base: request.base,
			duration: elapsed(text),
			rate: 0,
			dimensions: undefined,
			sample: () => text,
		};
	}

	const { width, height, rate } = choice.quality;
	const dimensions = width && height ? `${width} × ${height}` : undefined;
	const url = mediaUrl(choice.path, request.base).href;
	const playlist = await readPreview(url, request)
		.then((file) => file.blob.text())
		.catch(() => undefined);

	if (playlist) {
		checkPlaylist(playlist);
	}

	return {
		dimensions,
		rate,
		duration: (playlist && elapsed(playlist)) || undefined,
		sample: () => playlist,
		base: url,
	};
}

async function sample(text: string | undefined, request: PreviewRequest) {
	if (!text || /#EXT-X-(KEY|BYTERANGE):/.test(text)) {
		return;
	}

	const part = text.match(/^#EXTINF:([\d.]+)[^\n]*\n([^#\r\n]+)/m);

	if (!part) {
		return;
	}

	const init = text.match(/#EXT-X-MAP:URI="([^"]+)"/)?.[1];
	const { blob: chunk, total } = await readPreview(part[2], {
		...request,
		isSample: true,
	});
	const file = init
		? new Blob([(await readPreview(init, request)).blob, chunk])
		: chunk;
	const still = await frame(file).catch(() => undefined);

	return { ...still, rate: total && (total * bitsPerByte) / Number(part[1]) };
}

export async function summary(
	url: string,
	{
		signal,
		hasPoster,
		resources,
		lists,
	}: {
		signal: AbortSignal;
		hasPoster: boolean;
		resources?: ReadonlySet<string>;
		lists?: ReadonlyMap<string, string>;
	},
) {
	const request = {
		base: url,
		resources,
		lists,
		signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]),
	};
	const text = await (await readPreview(url, request)).blob.text();
	const info = await describe(text, request);
	const { duration } = info;

	async function capture() {
		if (hasPoster && info.dimensions && (info.rate || !duration)) {
			return;
		}

		return sample(info.sample(), { ...request, base: info.base });
	}

	const still = await capture().catch(() => undefined);
	const rate = info.rate || still?.rate;
	const estimate =
		duration && duration > 0 && rate && rate > 0 && Number.isFinite(rate)
			? Math.round((rate * duration) / bitsPerByte)
			: undefined;

	return {
		manifest: text,
		duration,
		dimensions: info.dimensions ?? still?.dimensions,
		preview: still?.preview,
		estimate,
	};
}
