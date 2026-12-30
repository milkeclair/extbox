import { type Observation, reports } from "./reports";

interface ResponseInfo {
	status: number;
	type?: string | null;
	redirected: boolean;
}

interface RequestInfo {
	url: URL;
	stage: "保存準備用の配信リスト" | "配信データ" | "保存開始時の配信リスト";
	shouldUseLogin: boolean;
	referrer: "あり" | "なし" | "送信しない" | "不明" | "ページの設定に従う";
	headers?: Observation["headers"];
}

function resource(path: string) {
	const suffix = path.match(/\.(m3u8|mpd|ts|m4s|mp4|aac|m4a|key)$/i)?.[1];

	return suffix?.toLowerCase() ?? "判別不可";
}

function contentType(value?: string | null) {
	const type = value?.split(";")[0].trim().toLowerCase();
	const known = [
		"text/html",
		"text/plain",
		"application/json",
		"application/xml",
		"application/octet-stream",
		"application/dash+xml",
		"application/vnd.apple.mpegurl",
		"application/x-mpegurl",
	];

	if (!type) {
		return "不明";
	}

	return known.includes(type) ? type : "その他";
}

export function httpFailure(request: RequestInfo, response: ResponseInfo) {
	const { url, stage, shouldUseLogin, referrer } = request;
	const error = new DOMException(
		`${stage}の取得に失敗しました（HTTP ${response.status}）`,
		"MediaError",
	);

	const time = Date.now();
	const entry: [string, string][] =
		stage === "保存準備用の配信リスト" && resource(url.pathname) === "m3u8"
			? [
					["失敗した対象", "最初のリスト（種類不明）"],
					["リストの再利用", "なし"],
				]
			: [];
	const compare = stage !== "配信データ" && !response.redirected;
	reports.set(error, {
		comparison: compare
			? { extbox: { time, status: response.status, headers: request.headers } }
			: undefined,
		origin: url.origin,
		fields: [
			["発生時刻", new Date(time).toISOString()],
			["処理", stage],
			...entry,
			["通信", `HTTP ${response.status} (GET)`],
			["対象形式", resource(url.pathname)],
			["クエリ", url.search ? "あり" : "なし"],
			["ログイン利用設定", shouldUseLogin ? "許可" : "無効"],
			["Referer", referrer],
			["リダイレクト", response.redirected ? "あり" : "なし"],
			["応答形式", contentType(response.type)],
		],
	});

	return error;
}
