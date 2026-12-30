import { afterEach, expect, test } from "bun:test";
import { convert } from "./convert";
import { inspect } from "./inspect";

const original = globalThis.fetch;
const url = "https://example.com/main.m3u8";
const manifest = "#EXTM3U\n#EXTINF:1,\npart.ts\n#EXT-X-ENDLIST";
const signal = new AbortController().signal;

afterEach(() => {
	globalThis.fetch = original;
});

test("匿名の保存準備ではプレビューで読んだ再生リストを再利用する", async () => {
	Reflect.set(globalThis, "fetch", () => {
		throw Error("再取得");
	});
	const result = await inspect({ url, manifest }, signal);

	expect(result.titles).toEqual(["オリジナル"]);
});

test("ログイン状態を使う場合は匿名のプレビューを使わず、拒否された段階を伝える", async () => {
	Reflect.set(
		globalThis,
		"fetch",
		async () => new Response(null, { status: 403 }),
	);

	await expect(inspect({ url, manifest, loginTab: 1 }, signal)).rejects.toThrow(
		/保存準備.*HTTP 403/,
	);
});

test("保存時に音声が変わっていたら別の音声で保存しない", async () => {
	const { signal } = new AbortController();

	await expect(
		convert(
			{
				url,
				signal,
				selection: { title: "日本語", index: 0 },
				live: () => {},
				stopping: () => false,
			},
			{ manifest, write: async () => {} },
		),
	).rejects.toThrow("音声の一覧");
});

test("ページの配信リストから音声を選び、後続のログイン利用先を維持する", async () => {
	const origin = new URL(url).origin;
	const page = { origin, lists: new Map([[url, manifest]]) };
	const result = await inspect({ url, page, loginTab: 1 }, signal);

	expect(result).toMatchObject({
		url,
		loginOrigin: origin,
		titles: ["オリジナル"],
	});
});

test("別クエリの配信リストは使わず、対象の保護判定を維持する", async () => {
	const origin = new URL(url).origin;
	const page = {
		origin,
		lists: new Map([[`${url}?version=1`, manifest]]),
	};
	const protectedList = `#EXTM3U\n#EXT-X-KEY:METHOD=SAMPLE-AES\n#EXTINF:2,\npart.ts\n#EXT-X-ENDLIST`;

	await expect(
		inspect({ url, page, manifest: protectedList }, signal),
	).rejects.toThrow("保護された配信");
});
