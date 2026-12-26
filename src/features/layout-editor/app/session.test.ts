import { expect, spyOn, test } from "bun:test";
import { start } from "./start";

function install(replacements: Record<string, unknown>) {
	const originals = Object.keys(replacements).map((name) => ({
		name,
		descriptor: Object.getOwnPropertyDescriptor(globalThis, name),
	}));

	for (const [name, value] of Object.entries(replacements)) {
		Object.defineProperty(globalThis, name, { value, configurable: true });
	}

	return () => {
		for (const { name, descriptor } of originals) {
			if (descriptor) {
				Object.defineProperty(globalThis, name, descriptor);
			} else {
				Reflect.deleteProperty(globalThis, name);
			}
		}
	};
}

function delayedStorage() {
	const waiting = Promise.withResolvers<void>();
	const pending = Promise.withResolvers<void>();
	const page = new URL("https://example.com/watch");
	const local = {
		async get(key: string | string[]) {
			if (key === `layout-editor:${page.origin}`) {
				waiting.resolve();
				await pending.promise;

				return {
					[key]: [
						{
							name: "配置",
							pattern: "/*",
							entries: [{ selector: "#video", patch: { hidden: true } }],
						},
					],
				};
			}

			return {};
		},
	};

	return { local, page, waiting, pending };
}

function setup() {
	const { local, page, waiting, pending } = delayedStorage();
	const handlers = new Set<
		(message: unknown) => Promise<unknown> | undefined
	>();
	function send(message: unknown) {
		for (const handler of handlers) {
			const result = handler(message);

			if (result) {
				return result;
			}
		}

		throw Error("受信処理が登録されていません");
	}

	const selectors: string[] = [];
	const runtime = {
		onMessage: {
			addListener: handlers.add.bind(handlers),
			removeListener: handlers.delete.bind(handlers),
		},
	};
	const storage = {
		local,
		sync: { get: async () => ({}) },
		onChanged: { addListener() {}, removeListener() {} },
	};

	const window = new EventTarget();
	const document = Object.assign(new EventTarget(), {
		querySelectorAll(selector: string) {
			selectors.push(selector);

			return [];
		},
	});
	const cleanup = install({
		MutationObserver: function Observer(callback: () => void) {
			return {
				observe: () => document.addEventListener("mutation", callback),
				disconnect: () => document.removeEventListener("mutation", callback),
			};
		},
		browser: { runtime, storage },
		document,
		window: Object.assign(window, { setInterval }),
		location: page,
	});
	function stop() {
		window.dispatchEvent(new Event("pagehide"));
		cleanup();
	}

	return { stop, send, selectors, waiting, pending };
}
test("指定した配置の読取中にリセットしたら、遅れて届いた配置を解決しない", async () => {
	const { stop, send, selectors, waiting, pending } = setup();
	try {
		start(Symbol());
		const choice = {
			id: "layout-editor",
			url: location.href,
			preset: { name: "配置", local: true },
		};
		const load = send(choice);
		await waiting.promise;
		await send({ id: "layout-editor", action: "reset" });
		pending.resolve();
		await load;
		expect(selectors).toEqual([]);
		await send(choice);
		expect(selectors).toEqual(["#video"]);
	} finally {
		stop();
	}
});

test("配置名と保存元を区別し、遷移後のページには適用しない", async () => {
	const { stop, send, selectors, pending } = setup();
	try {
		start(Symbol());
		pending.resolve();
		const choice = {
			id: "layout-editor",
			url: location.href,
			preset: { name: "配置", local: true },
		};
		expect(
			await send({ ...choice, url: "https://example.com/another" }),
		).toContain("ページが変わりました");
		expect(
			await send({ ...choice, preset: { name: "配置", local: false } }),
		).toContain("保存した配置が見つかりません");
		expect(selectors).toEqual([]);
		expect(await send(choice)).toContain("一致する領域");
		expect(selectors).toEqual(["#video"]);
	} finally {
		stop();
	}
});

test("SPAの描画で移動先をすぐ読み取り、同じURLの再描画では読み直さない", () => {
	const { stop } = setup();
	using read = spyOn(browser.storage.local, "get");

	try {
		start(Symbol());
		location.pathname = "/profile";
		document.dispatchEvent(new Event("mutation"));
		document.dispatchEvent(new Event("mutation"));

		expect(read).toHaveBeenCalledTimes(2);
		expect(read).toHaveBeenLastCalledWith(
			expect.arrayContaining([
				"layout-editor:last:https://example.com/profile",
			]),
		);
	} finally {
		stop();
	}
});
