import type { Track } from "./choices";
import type { RequestSource } from "./inspect";
import type { renditions } from "./quality/renditions";

type Context = {
	url: string;
	selection: Pick<NonNullable<RequestSource["page"]>, "lists" | "observed">;
};

type Videos = ReturnType<typeof renditions>;

function quality({ quality: { width, height, rate } }: Videos[number]) {
	if (width && height) {
		return `${width} × ${height}`;
	}

	return rate ? `${rate} bps` : "不明";
}

function resolve(path: string | undefined, base: string) {
	return path && URL.canParse(path, base)
		? new URL(path, base).href
		: undefined;
}

function observed(source: Context, videos: Videos) {
	const names = new Set<string>();

	for (const video of videos) {
		const url = resolve(video.path, source.url);

		if (
			url &&
			(source.selection.observed?.has(url) || source.selection.lists?.has(url))
		) {
			names.add(quality(video));
		}
	}

	return [...names].join("、") || "未観測";
}

function role(
	path: string,
	{ base, video, audio }: { base: string; video?: string; audio?: string },
) {
	if (path === base) {
		return "親リスト";
	}

	if (path === video && path === audio) {
		return "映像と音声の共通リスト";
	}

	if (path === video) {
		return "映像リスト";
	}

	return path === audio ? "音声リスト" : "配信データ";
}

export function playlistReport(
	source: Context,
	{
		path,
		master,
		reused,
	}: {
		path: string;
		master?: Track["master"];
		reused: ReadonlySet<string>;
	},
): [string, string][] {
	const base = source.url;
	const root = source.selection.lists?.has(base)
		? "ページから再利用"
		: "Extboxで取得";

	if (!master) {
		if (path === base) {
			return [["失敗した対象", "単独リスト"]];
		}

		return [
			["失敗した対象", "配信データ"],
			["単独リスト", root],
		];
	}

	const [selected] = master.videos;
	const video = resolve(selected.path, base);
	const audio = resolve(master.audio, base);

	function usage(url: string | undefined) {
		if (url === path) {
			return "取得失敗";
		}

		return url && reused.has(url) ? "ページから再利用" : "再利用なし";
	}

	const rows: [string, string][] = [
		["失敗した対象", role(path, { base, video, audio })],
		["ページの取得画質", observed(source, master.videos)],
		["Extboxの選択画質", quality(selected)],
	];

	if (path === base) {
		return rows;
	}

	rows.push(["親リスト", root], ["映像リスト", usage(video)]);

	if (audio) {
		rows.push(["音声リスト", usage(audio)]);
	}

	return rows;
}
