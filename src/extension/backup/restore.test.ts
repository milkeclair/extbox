import { expect, test } from "bun:test";
import { restore } from "./restore";
import { snapshot } from "./snapshot";

function area(values: Record<string, unknown>) {
	return {
		get: async () => structuredClone(values),
		set: async (update: Record<string, unknown>) =>
			Object.assign(values, update),
	};
}

function fixture(isAccepted = true) {
	const sync: Record<string, unknown> = {};
	const local: Record<string, unknown> = {};
	const storage = { sync: area(sync), local: area(local) };
	const globals = { browser: { storage }, confirm: () => isAccepted };
	const prior = Object.entries(globals).map(([key, value]) => {
		const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
		Object.defineProperty(globalThis, key, { configurable: true, value });

		return { key, descriptor };
	});

	return {
		sync,
		local,
		[Symbol.dispose]() {
			for (const { key, descriptor } of prior) {
				if (descriptor) {
					Object.defineProperty(globalThis, key, descriptor);
				} else {
					Reflect.deleteProperty(globalThis, key);
				}
			}
		},
	};
}

function file(value: unknown) {
	return new File([JSON.stringify(value)], "extbox.json");
}

const features = [
	{ id: "reader", info: { name: "記事", description: "記事を表示" } },
];
const registry = { features, importers: {} };
const local = {
	disabled: ["reader"],
	"reader:sites": ["https://example.com/*"],
};
const sync = { reader: true, theme: "dark", menus: false, "@order": "reader" };

test("同期設定と端末設定をそれぞれ元の領域に戻す", async () => {
	using page = fixture();
	Object.assign(page.sync, sync);
	Object.assign(page.local, local);
	const backup = await snapshot(features);
	expect(backup).toEqual({ version: 2, sync, local });

	Object.assign(page.sync, { reader: false });
	Object.assign(page.local, { disabled: [] });
	await restore(registry, file(backup));

	expect(page.sync).toEqual(sync);
	expect(page.local).toEqual(local);
});

test("端末設定に不正な値があれば同期設定も書き込まない", async () => {
	using page = fixture();
	const bad = file({ version: 2, sync, local: { disabled: 1 } });

	await expect(restore(registry, bad)).rejects.toThrow();
	expect(page.sync).toEqual({});
	expect(page.local).toEqual({});
});

test("キャンセルで既存のデータを保持する", async () => {
	using page = fixture(false);
	await restore(registry, file({ version: 2, sync, local }));

	expect(page.sync).toEqual({});
	expect(page.local).toEqual({});
});

test("以前のバックアップから同期設定だけを取り込める", async () => {
	using page = fixture();
	Object.assign(page.local, local);
	await restore(
		registry,
		file({ version: 1, theme: "dark", settings: { reader: true } }),
	);

	expect(page.sync.reader).toBe(true);
	expect(page.local).toEqual(local);
});
