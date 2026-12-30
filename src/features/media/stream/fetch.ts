import { mediaUrl } from "../detect/url";

export async function fetchMedia(
	path: string,
	{
		signal,
		loginOrigin,
		stage,
	}: {
		signal?: AbortSignal;
		loginOrigin?: string;
		stage: "保存準備用の配信リスト" | "配信データ";
	},
) {
	const url = mediaUrl(path);
	const loggedIn = url.origin === loginOrigin;
	const response = await fetch(url, {
		signal,
		credentials: loggedIn ? "include" : "omit",
		referrerPolicy: "no-referrer",
		// ログインを許可した送信先から別のサイトに認証付きリクエストを転送させない。
		redirect: loggedIn ? "error" : "follow",
		cache: "no-store",
	}).catch(() => {
		throw new DOMException(
			`${stage}の取得時に接続できませんでした`,
			"MediaError",
		);
	});

	if (!response.ok) {
		throw new DOMException(
			`${stage}の取得に失敗しました（HTTP ${response.status}）`,
			stage === "保存準備用の配信リスト" && !response.redirected
				? "PlaylistError"
				: "MediaError",
		);
	}

	return response;
}
