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
	const preview = "https://example.com/poster.jpg";
	const [item] = collect([{ url }, { url, kind: "video", preview }]);

	expect(item.kind).toBe("hls");
	expect(item.preview).toBe(preview);
});

test("認証情報付きのポスターをプレビューに使わない", () => {
	const url = "https://example.com/movie.mp4";
	const preview = "https://user@example.com/poster.jpg";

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
		"イベント",
	);

	expect(video.label).toBe("イベント");
	expect(stream.bytes).toBeUndefined();
});
