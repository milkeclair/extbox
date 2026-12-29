import { expect, test } from "bun:test";
import { collect } from "./collect";

test("通信と画像要素をまとめ、寸法を保持し署名クエリを表示名から除く", () => {
	const url = "https://example.com/a.PNG?id=1";
	const width = 640;
	const height = 480;

	expect(collect([{ url }, { url, kind: "image", width, height }])).toEqual([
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
