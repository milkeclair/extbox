import { expect, test } from "bun:test";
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
	const commands: { send?: (message: unknown) => Promise<boolean> } = {};
	const selectors: string[] = [];
	const runtime = {
		onMessage: {
			addListener(receive: typeof commands.send) {
				commands.send = receive;
			},
			removeListener() {},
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
		browser: { runtime, storage },
		document,
		window: Object.assign(window, { setInterval }),
		location: page,
	});
	function stop() {
		window.dispatchEvent(new Event("pagehide"));
		cleanup();
	}

	return { stop, commands, selectors, waiting, pending };
}
test("次の配置の読取中にリセットしたら、遅れて届いた配置を解決しない", async () => {
	const { stop, commands, selectors, waiting, pending } = setup();
	try {
		start(Symbol());
		const send = commands.send;

		if (!send) {
			throw Error("受信処理が登録されていません");
		}

		const next = { id: "layout-editor", action: "next" };
		const load = send(next);
		await waiting.promise;
		await send({ ...next, action: "reset" });
		pending.resolve();
		await load;
		expect(selectors).toEqual([]);
		await send(next);
		expect(selectors).toEqual(["#video"]);
	} finally {
		stop();
	}
});
