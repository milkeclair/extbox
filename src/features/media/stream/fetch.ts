import { mediaUrl } from "../detect/url";

export async function fetchMedia(path: string, signal?: AbortSignal) {
	const response = await fetch(mediaUrl(path), {
		signal,
		credentials: "omit",
		referrerPolicy: "no-referrer",
		cache: "no-store",
		redirect: "follow",
	}).catch(() => {
		throw new DOMException("配信元に接続できませんでした", "MediaError");
	});

	if (!response.ok) {
		throw new DOMException(
			`配信データの取得に失敗しました（HTTP ${response.status}）`,
			"MediaError",
		);
	}

	return response;
}
