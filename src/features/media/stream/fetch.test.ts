import { afterEach, expect, test } from "bun:test";
import { fetchMedia } from "./fetch";

const original = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = original;
});

test("配信元が拒否したときにURLを伏せてステータスを伝える", async () => {
	Reflect.set(
		globalThis,
		"fetch",
		async () => new Response(null, { status: 403 }),
	);

	await expect(
		fetchMedia("https://example.com/test.ts?secret=x"),
	).rejects.toThrow(/^配信データの取得に失敗しました（HTTP 403）$/);
});
