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
		fetchMedia("https://example.com/test.ts?secret=x", { stage: "配信データ" }),
	).rejects.toThrow(/^配信データの取得に失敗しました（HTTP 403）$/);
});

test("ログイン状態を使うのは同じオリジンだけで、認証付きの転送は追わない", async () => {
	const loginOrigin = "https://example.com";
	const sent: RequestInit[] = [];
	Reflect.set(globalThis, "fetch", async (url: URL, options: RequestInit) => {
		sent.push(options);

		return new Response(url.pathname);
	});

	await fetchMedia(`${loginOrigin}/a.ts`, { stage: "配信データ", loginOrigin });
	await fetchMedia("https://cdn.example.com/b.ts", {
		stage: "配信データ",
		loginOrigin,
	});
	await fetchMedia("https://example.com/a.ts", { stage: "配信データ" });

	expect(sent[0]).toMatchObject({ credentials: "include", redirect: "error" });
	expect(sent[1].credentials).toBe("omit");
	expect(sent[2].credentials).toBe("omit");
});
