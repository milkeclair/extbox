import { fileBytes } from "../detect/length";
import { mediaUrl } from "../detect/url";

const maxBytes = 4_194_304;

export interface PreviewRequest {
	base: string;
	signal: AbortSignal;
	resources?: ReadonlySet<string>;
	lists?: ReadonlyMap<string, string>;
}

async function readBody(
	body: ReadableStream<Uint8Array<ArrayBuffer>>,
	isSample: boolean,
) {
	const reader = body.getReader();
	const chunks: Uint8Array<ArrayBuffer>[] = [];
	const total = { bytes: 0 };

	try {
		while (true) {
			const { done, value } = await reader.read();

			if (done) {
				return { blob: new Blob(chunks), complete: true };
			}

			const remaining = maxBytes - total.bytes;

			if (isSample && value.byteLength >= remaining) {
				chunks.push(value.subarray(0, remaining));

				return { blob: new Blob(chunks), complete: false };
			}

			if (value.byteLength > remaining) {
				throw Error("プレビューの上限を超えました");
			}

			chunks.push(value);
			total.bytes += value.byteLength;
		}
	} finally {
		await reader.cancel();
	}
}

export async function readPreview(
	path: string,
	request: PreviewRequest & { isSample?: boolean },
) {
	const { base, signal, resources, isSample = false } = request;
	const url = mediaUrl(path, base);

	const cached = request.lists?.get(url.href);

	if (!isSample && cached) {
		const blob = new Blob([cached]);

		return { blob, total: blob.size };
	}

	if (url.origin !== new URL(base).origin && !resources?.has(url.href)) {
		throw Error("未確認の配信元です");
	}

	const response = await fetch(url, {
		signal,
		headers: isSample ? { Range: `bytes=0-${maxBytes - 1}` } : undefined,
		credentials: "omit",
		referrerPolicy: "no-referrer",
		redirect: "error",
	});

	if (!response.ok || !response.body) {
		throw Error("プレビューを取得できません");
	}

	const { blob, complete } = await readBody(response.body, isSample);
	const full = 200;
	const total =
		fileBytes(response.status, response.headers) ??
		(complete && response.status === full ? blob.size : undefined);

	return { blob, total };
}
