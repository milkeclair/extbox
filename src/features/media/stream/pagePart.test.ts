import { expect, test } from "bun:test";
import { pagePart } from "./pagePart";

const url = "https://media.example.com/main.m3u8";
const context = { tabId: 1, url: "https://example.com/player" };
const signal = new AbortController().signal;
const selection = {
	index: 0,
	title: "映像",
	context,
	lists: new Map([[url, "#EXTM3U"]]),
};

test("ページ通信の対象を再利用したHLSの配信元だけに絞る", () => {
	const source = { url, selection, signal };
	const other = "https://other.example.com/segment.ts";
	const segment = new URL("segment.ts", url).href;

	expect(pagePart(other, source)).toBeUndefined();
	expect(
		pagePart(segment, {
			...source,
			selection: { ...selection, lists: new Map() },
		}),
	).toBeUndefined();
	expect(
		pagePart(segment, {
			...source,
			selection: { ...selection, context: { ...context, url } },
		}),
	).toBeUndefined();
});

test("中止した保存では次の断片を元のタブに要求しない", async () => {
	const controller = new AbortController();
	controller.abort();

	await expect(
		pagePart(new URL("segment.ts", url).href, {
			url,
			selection,
			signal: controller.signal,
		}),
	).rejects.toThrow();
});
