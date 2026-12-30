import { afterEach, expect, test } from "bun:test";
import { reports } from "../diagnostics/reports";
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

test("403の共有項目からホスト、パス、クエリ値、応答本文と任意のヘッダー値を除外する", async () => {
	const url =
		"https://private.example.com/private-name/main.m3u8?secret=private-token";
	Reflect.set(
		globalThis,
		"fetch",
		async () =>
			new Response("private-body", {
				status: 403,
				headers: {
					"Content-Type": "text/html; private=value",
					"X-Request-Id": "private-id",
				},
			}),
	);

	const error = await fetchMedia(url, {
		stage: "保存準備用の配信リスト",
		loginOrigin: new URL(url).origin,
	}).catch((cause: unknown) => cause);

	if (!(error instanceof DOMException)) {
		throw Error("HTTPエラーが必要です");
	}

	const report = reports.get(error);
	expect(report?.origin).toBe("https://private.example.com");
	expect(report?.fields).toContainEqual(["対象形式", "m3u8"]);
	expect(report?.fields).toContainEqual(["応答形式", "text/html"]);
	expect(report?.fields).toContainEqual(["クエリ", "あり"]);
	expect(report?.fields).toContainEqual(["ログイン利用設定", "許可"]);
	expect(JSON.stringify(report?.fields)).not.toMatch(
		/private|secret|example\.com|main\.m3u8/,
	);
});
