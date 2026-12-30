import { mediaUrl } from "../detect/url";
import { httpFailure } from "../diagnostics/http";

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
		throw httpFailure(
			{
				url: response.url ? new URL(response.url) : url,
				stage,
				shouldUseLogin: loggedIn,
				referrer: "送信しない",
			},
			{
				status: response.status,
				type: response.headers.get("content-type"),
				redirected: response.redirected,
			},
		);
	}

	return response;
}
