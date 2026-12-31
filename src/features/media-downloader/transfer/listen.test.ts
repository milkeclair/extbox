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
		},
	});
	const activate = listen();
	activate(true);

	try {
		const send = await view.send;
		const source = {
			url: "https://example.com/a.m3u8",
			filename: "a.mp4",
			manifest: [
				"#EXTM3U",
				'#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="sound",NAME="A",URI="a.m3u8"',
				'#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="sound",NAME="B",URI="b.m3u8"',
				'#EXT-X-STREAM-INF:BANDWIDTH=500000,AUDIO="sound"',
				"video.m3u8",
			].join("\n"),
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

		expect(items.map((item) => [item.file.name, item.phase])).toEqual([
			["a.mp4", "ready"],
			["b.mp4", "ready"],
			["a.mp4", "ready"],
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
