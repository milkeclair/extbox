import { afterEach, expect, test } from "bun:test";
import { cache } from "./cache";
import { type Session, sessionKey } from "./session";

const original = Object.getOwnPropertyDescriptor(globalThis, "browser");
const first = 1;
const second = 2;
const video = { kind: "video", url: "https://example.com/movie" } as const;

afterEach(() => {
	if (original) {
		Object.defineProperty(globalThis, "browser", original);
	} else {
		Reflect.deleteProperty(globalThis, "browser");
	}
});

function setup() {
	const stored: Record<string, Session> = {};
	const session = {
		get: async () => stored,
		set: async (values: Record<string, Session>) =>
			Object.assign(stored, values),
		remove: async (keys: string | string[]) => {
			for (const key of [keys].flat()) {
				Reflect.deleteProperty(stored, key);
			}
		},
		getKeys: async () => Object.keys(stored),
	};
	const tabs = {
		get: async (id: number) => ({ url: `https://example.com/${id}` }),
	};
	Object.defineProperty(globalThis, "browser", {
		value: { storage: { session }, tabs },
		configurable: true,
	});

	return { stored, results: cache() };
}

const flushWait = 200;

test("タブごとに結果を分け、重複をまとめて閉じたタブを破棄する", async () => {
	const { stored, results } = setup();
	results.add(first, video);
	results.add(first, video);
	results.add(second, { ...video, url: "https://example.com/another" });
	await Bun.sleep(flushWait);

	expect(stored[sessionKey(first)].items).toEqual([video]);
	expect(stored[sessionKey(second)].items[0].url).toBe(
		"https://example.com/another",
	);
	results.forget(first);
	expect(stored[sessionKey(first)]).toBeUndefined();
	expect(stored[sessionKey(second)]).toBeDefined();
});

test("無効化で未反映分も破棄し、ほかのセッションキーには触れない", async () => {
	const { stored, results } = setup();
	stored.other = { page: "https://example.com", items: [] };
	stored[sessionKey(second)] = { page: "https://example.com", items: [video] };
	results.add(first, video);
	await results.clear();
	await Bun.sleep(flushWait);

	expect(Object.keys(stored)).toEqual(["other"]);
});

test("配信リストの取得失敗では本文を破棄し、失敗だけのURLは保存しない", async () => {
	const { stored, results } = setup();
	const list = { kind: "hls", url: "https://example.com/list.m3u8" } as const;
	results.add(first, { ...list });
	results.add(first, { ...list, manifest: "#EXTM3U" });
	results.add(first, { ...list, invalidate: true });
	results.add(first, {
		...list,
		url: "https://example.com/other.m3u8",
		invalidate: true,
	});
	await Bun.sleep(flushWait);

	expect(stored[sessionKey(first)].items).toEqual([list]);
});
