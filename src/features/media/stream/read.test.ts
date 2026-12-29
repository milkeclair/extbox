import { afterEach, expect, test } from "bun:test";
import { readPreview } from "./read";

const original = globalThis.fetch;
const request = {
	base: "https://example.com/playlist.m3u8",
	signal: new AbortController().signal,
	isSample: true,
};

afterEach(() => {
	globalThis.fetch = original;
});

test("別の配信元はページで読み込まれたURLだけを許可する", async () => {
	const url = "https://media.example.org/a.ts";
	const resources = new Set([url]);
	const calls: string[] = [];
	Reflect.set(globalThis, "fetch", async (input: URL) => {
		calls.push(input.href);

		return new Response("sample");
	});

	await expect(
		readPreview(`${url}?other`, { ...request, resources }),
	).rejects.toThrow();
	await readPreview(url, { ...request, resources });
	expect(calls).toEqual([url]);
});

test("範囲指定を無視するサーバーでも先頭部分だけを保持し、推定には全長を使う", async () => {
	const limit = 4_194_304;
	const length = limit + 1;
	Reflect.set(
		globalThis,
		"fetch",
		async () =>
			new Response(new Uint8Array(length), {
				headers: { "Content-Length": String(length) },
			}),
	);
	const { blob, total } = await readPreview("video.ts", request);

	expect(blob.size).toBe(limit);
	expect(total).toBe(length);
});

test("範囲応答の総容量が不明なら断片の取得量を全長にしない", async () => {
	Reflect.set(
		globalThis,
		"fetch",
		async () =>
			new Response("sample", {
				status: 206,
				headers: { "Content-Length": "6", "Content-Range": "bytes 0-5/*" },
			}),
	);
	const { total } = await readPreview("video.ts", request);

	expect(total).toBeUndefined();
});
