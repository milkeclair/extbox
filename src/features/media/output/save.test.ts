import { expect, test } from "bun:test";
import completed from "./complete.json";
import { save } from "./save";

function fixture() {
	const previous = Object.getOwnPropertyDescriptor(globalThis, "browser");
	const removed: number[] = [];
	const callbacks = new Set<unknown>();

	const event = {
		addListener: (handler: unknown) => callbacks.add(handler),
		removeListener: (handler: unknown) => callbacks.delete(handler),
	};

	const downloads = {
		download: async () => 1,
		search: async () => [completed],
		removeFile: async (downloadId: number) => removed.push(downloadId),
		cancel: async () => {},
	};
	const webRequest = Object.fromEntries(
		["onBeforeSendHeaders", "onHeadersReceived", "onSendHeaders"].map((key) => [
			key,
			event,
		]),
	);

	Object.defineProperty(globalThis, "browser", {
		configurable: true,
		value: { downloads, webRequest },
	});

	return {
		removed,
		callbacks,
		[Symbol.dispose]() {
			if (previous) {
				Object.defineProperty(globalThis, "browser", previous);
			} else {
				Reflect.deleteProperty(globalThis, "browser");
			}
		},
	};
}

test("結合を経由しなかったダウンロードは完了表示を信用せず除去する", async () => {
	using view = fixture();
	const controller = new AbortController();
	const source = {
		url: "https://example.com/master.m3u8",
		selection: { index: 0, title: "オリジナル" },
		signal: controller.signal,
		stopping: () => false,
		live: () => {},
	};

	await expect(
		save(source, {
			filename: "media.mp4",
			controller,
			progress: () => {},
			paused: () => false,
		}),
	).rejects.toThrow();
	expect(view.removed).toEqual([1]);
	expect(view.callbacks.size).toBe(0);
});
