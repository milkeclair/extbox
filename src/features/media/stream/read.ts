import { mediaUrl } from "../detect/url";

const maxBytes = 4_194_304;

export async function readPreview(
	path: string,
	{ base, signal }: { base: string; signal: AbortSignal },
) {
	const url = mediaUrl(path, base);

	if (url.origin !== new URL(base).origin) {
		throw Error("別の配信元です");
	}

	const response = await fetch(url, {
		signal,
		credentials: "omit",
		referrerPolicy: "no-referrer",
		redirect: "error",
	});

	if (!response.ok || !response.body) {
		throw Error("プレビューを取得できません");
	}

	const reader = response.body.getReader();
	const chunks: Uint8Array<ArrayBuffer>[] = [];
	const total = { bytes: 0 };

	try {
		while (true) {
			const { done, value } = await reader.read();

			if (done) {
				return new Blob(chunks);
			}

			total.bytes += value.byteLength;

			if (total.bytes > maxBytes) {
				throw Error("プレビューの上限を超えました");
			}

			chunks.push(value);
		}
	} finally {
		await reader.cancel();
	}
}
