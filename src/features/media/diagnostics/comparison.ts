import type { Observation, Report } from "./reports";

const labels = {
	cookie: "Cookie",
	authorization: "Authorization",
	referer: "Referer",
	origin: "Origin",
	range: "Range",
} as const;

function column(item?: Observation) {
	const start = 11;
	const end = 19;
	const headers = item?.headers;

	return [
		item ? String(item.status) : "未観測",
		item ? new Date(item.time).toISOString().slice(start, end) : "—",
		...Object.keys(labels).map((key) => {
			if (!headers) {
				return "不明";
			}

			return headers.some((name) => name === key) ? "あり" : "なし";
		}),
	];
}

export function comparison(observations: Report["comparison"]) {
	if (!observations) {
		return [];
	}

	const page = column(observations.page);
	const extbox = column(observations.extbox);

	return ["HTTP", "時刻 (UTC)", ...Object.values(labels)].map(
		(label, index) => [label, page[index], extbox[index]] as const,
	);
}
