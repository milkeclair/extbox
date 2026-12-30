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

test("匿名の画質選択ではプレビューで読んだ再生リストを再利用する", async () => {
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
		/画質選択.*HTTP 403/,
	);
});

test("保存時に画質が変わっていたら別の画質で保存しない", async () => {
	const { signal } = new AbortController();

	await expect(
		convert(
			{
				url,
				signal,
				selection: { title: "720p", index: 0 },
				live: () => {},
				stopping: () => false,
			},
			{ manifest, write: async () => {} },
		),
	).rejects.toThrow("画質の一覧");
});
