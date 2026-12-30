import { expect, test } from "bun:test";
import type { Progress } from "./job";
import { type Command, listen } from "./listen";

function popup() {
	const popupUrl = "moz-extension://test/popup.html";
	const received = Promise.withResolvers<Progress[]>();
	const messages = Promise.withResolvers<(command: Command) => void>();
	const closed = Promise.withResolvers<() => void>();

	const port = {
		name: "media-downloader",
		sender: { url: popupUrl },
		postMessage(items: Progress[]) {
			if (items.length) {
				received.resolve(items);
			}
		},
		onMessage: { addListener: messages.resolve },
		onDisconnect: { addListener: closed.resolve },
	};
	const runtime = {
		onConnect: {
			addListener: (connect: (value: typeof port) => void) => connect(port),
		},
	};

	Reflect.set(runtime, "getURL", () => popupUrl);

	return {
		runtime,
		received: received.promise,
		send: messages.promise,
		close: closed.promise,
	};
}

test("同じタブでの連打だけをまとめ、別URLと別タブは独立した保存にする", async () => {
	const previous = Object.getOwnPropertyDescriptor(globalThis, "browser");
	const view = popup();
	Object.defineProperty(globalThis, "browser", {
		configurable: true,
		value: {
			runtime: view.runtime,
			permissions: { contains: async () => false },
		},
	});
	const activate = listen();
	activate(true);

	try {
		const send = await view.send;
		const source = {
			url: "https://example.com/a.m3u8",
			filename: "a.mp4",
			manifest: "#EXTM3U\n#EXTINF:1,\none.ts\n#EXT-X-ENDLIST",
		};

		send({ tabId: 1, source });
		send({ tabId: 1, source });
		send({
			tabId: 1,
			source: {
				...source,
				url: "https://example.com/b.m3u8",
				filename: "b.mp4",
			},
		});
		send({ source, tabId: 2 });

		const items = await view.received;

		expect(items.map((item) => item.file.name)).toEqual([
			"a.mp4",
			"b.mp4",
			"a.mp4",
		]);
		expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
	} finally {
		activate(false);
		(await view.close)();

		if (previous) {
			Object.defineProperty(globalThis, "browser", previous);
		} else {
			Reflect.deleteProperty(globalThis, "browser");
		}
	}
});
