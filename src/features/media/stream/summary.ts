import { mediaUrl } from "../detect/url";
import { checkPlaylist } from "./check";
import { dashSummary } from "./dash/summary";
import { frame } from "./frame";
import { readPreview } from "./read";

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

async function describe(
	text: string,
	request: { base: string; signal: AbortSignal },
) {
	if (!text.trimStart().startsWith("#EXTM3U")) {
		return dashSummary(request.base, text);
	}

	checkPlaylist(text);
	const choice = text.match(/^#EXT-X-STREAM-INF:(.+)\r?\n([^#\r\n]+)/m);
	const info = choice?.[1] ?? "";
	const rate = Number(
		info.match(/AVERAGE-BANDWIDTH=(\d+)/)?.[1] ??
			info.match(/BANDWIDTH=(\d+)/)?.[1],
	);
	const dimensions = info
		.match(/RESOLUTION=(\d+x\d+)/)?.[1]
		.replace("x", " × ");

	if (!choice) {
		return {
			base: request.base,
			duration: elapsed(text),
			rate,
			dimensions,
			sample: () => text,
		};
	}

	const url = mediaUrl(choice[2], request.base).href;
	const playlist = await readPreview(url, request)
		.then((file) => file.text())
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

async function sample(
	text: string | undefined,
	request: { base: string; signal: AbortSignal },
) {
	if (!text || /#EXT-X-(KEY|BYTERANGE):/.test(text)) {
		return;
	}

	const part = text.match(/^#EXTINF:([\d.]+)[^\n]*\n([^#\r\n]+)/m);

	if (!part) {
		return;
	}

	const init = text.match(/#EXT-X-MAP:URI="([^"]+)"/)?.[1];
	const chunk = await readPreview(part[2], request);
	const file = init
		? new Blob([await readPreview(init, request), chunk])
		: chunk;
	const still = await frame(file).catch(() => undefined);

	return { ...still, rate: (chunk.size * bitsPerByte) / Number(part[1]) };
}

export async function summary(
	url: string,
	{ signal, hasPoster }: { signal: AbortSignal; hasPoster: boolean },
) {
	const request = {
		base: url,
		signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]),
	};
	const text = await (await readPreview(url, request)).text();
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
		duration,
		dimensions: info.dimensions ?? still?.dimensions,
		preview: still?.preview,
		estimate,
	};
}
