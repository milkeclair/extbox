import { expect, test } from "bun:test";
import { collect } from "./collect";

test("通信と画像要素をまとめ、寸法を保持し署名クエリを表示名から除く", () => {
	const url = "https://example.com/a.PNG?id=1";
	const dimensions = "640 × 480";

	expect(collect([{ url }, { url, kind: "image", dimensions }])).toEqual([
		{ url, kind: "image", dimensions: "640 × 480", label: "a.PNG" },
	]);
});

test("ページのスクリプトやメディア断片を除き、動画・音声・字幕を分類する", () => {
	const names = [
		"a.mp4",
		"b.m4a",
		"c.vtt",
		"segment.m4s",
		"favicon.ico",
		"app.js",
	];
	const candidates = names.map((name) => ({
		url: `https://example.com/${name}`,
	}));

	expect(collect(candidates).map((item) => item.kind)).toEqual([
		"video",
		"audio",
		"subtitle",
	]);
	expect(collect([{ url: "javascript:void(0)", kind: "audio" }])).toEqual([]);
});

test("通信で先に見つけた配信にも動画要素のプレビューを付ける", () => {
	const url = "https://example.com/movie.m3u8";
	const preview = { posters: ["https://example.com/poster.jpg"] };
	const [item] = collect([{ url }, { url, kind: "video", preview }]);

	expect(item.kind).toBe("hls");
	expect(item.preview).toEqual(preview);
});

test("認証情報付きのポスターをプレビューに使わない", () => {
	const url = "https://example.com/movie.mp4";
	const preview = { posters: ["https://user@example.com/poster.jpg"] };

	expect(collect([{ url, preview }])[0].preview).toBeUndefined();
});

test("動画の名前、再生時間、解像度と通信の容量をまとめる", () => {
	const url = "https://example.com/movie.mp4";
	const bytes = 32000;
	const duration = 120;
	const dimensions = "1920 × 1080";
	const [item] = collect([
		{ url, bytes },
		{ url, label: "紹介映像", duration, dimensions },
		{ url, kind: "video" },
	]);

	expect(item).toMatchObject({
		label: "紹介映像",
		bytes,
		duration,
		dimensions,
	});
});

test("名前のない動画にはページ名を使い、配信リストの容量は表示しない", () => {
	const [video, stream] = collect(
		[
			{ url: "blob:https://example.com/id", kind: "video" },
			{ url: "https://example.com/stream.m3u8", bytes: 150 },
		],
		{ title: "イベント" },
	);

	expect(video.label).toBe("イベント");
	expect(stream.bytes).toBeUndefined();
});

test("単一の配信にページのタイトルとblobプレイヤーの表示情報を使う", () => {
	const stream = { url: "https://example.com/index.m3u8" };
	const player = {
		url: "blob:https://example.com/video",
		kind: "video",
		dimensions: "640 × 360",
		duration: 90,
		preview: { posters: [], frame: "data:image/jpeg;base64,YQ==" },
	} as const;
	const [item] = collect([stream, player], { title: "紹介映像" });

	expect(item).toMatchObject({
		url: stream.url,
		label: "紹介映像",
		dimensions: player.dimensions,
		duration: player.duration,
		preview: player.preview,
	});
});

test("無関係な動画のフレームを複数配信に使い回さない", () => {
	const items = collect(
		[
			{ url: "https://example.com/main.m3u8" },
			{ url: "https://example.com/other.mpd" },
			{
				url: "blob:https://example.com/video",
				kind: "video",
				preview: { posters: [], frame: "data:image/jpeg;base64,YQ==" },
			},
		],
		{ title: "一覧" },
	);

	expect(items[0].preview).toBeUndefined();
	expect(items[1].preview).toBeUndefined();
});

test("動画とページの掲載画像を重複なく残し、リンク切れに備えて映像も保持する", () => {
	const poster = "https://example.com/poster.jpg";
	const cover = "https://example.com/cover.jpg";
	const frame = "data:image/jpeg;base64,YQ==";
	const [item] = collect(
		[
			{ url: "https://example.com/live.m3u8" },
			{
				url: "blob:https://example.com/video",
				kind: "video",
				preview: { posters: [poster], frame },
			},
		],
		{ title: "番組", posters: [poster, cover] },
	);

	expect(item.preview).toEqual({ posters: [poster, cover], frame });
});
