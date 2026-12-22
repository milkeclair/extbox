import { expect, test } from "bun:test";
import { key } from "../app/presets/manual/key";
import { domains } from "./domains";

function storage(values: Record<string, unknown>) {
	return { getKeys: async () => Object.keys(values), get: async () => values };
}

test("保存済みのドメインだけを並べ、同じ保存先の直近のタブを使う", async () => {
	const original = Object.getOwnPropertyDescriptor(globalThis, "browser");
	const site = "https://example.org";
	const other = "http://example.org";
	const closed = "https://other.example";
	const preset = [{ name: "test", pattern: "/*", entries: [] }];

	const local = storage({ [key(site)]: preset, [key(other)]: preset });
	const sync = storage({
		[key(site)]: preset,
		[key(closed)]: preset,
		[key("https://empty.example")]: [],
	});
	const tabs = [
		{ id: 1, url: `${site}/old`, lastAccessed: 1 },
		{ id: 2, url: `${site}/new`, lastAccessed: 2 },
		{ id: 3, url: `${site}.invalid/`, lastAccessed: 3 },
	];
	const api = {
		storage: { local: { get: local.get }, sync },
		tabs: { query: async () => tabs },
	};
	Object.defineProperty(globalThis, "browser", {
		value: api,
		configurable: true,
	});
	try {
		const saved = await domains();
		expect([...saved.keys()]).toEqual(["example.org", "other.example"]);
		expect(saved.get("example.org")?.map((item) => item.tabId)).toEqual([
			2,
			undefined,
		]);
		expect(saved.get("other.example")?.[0].url).toBe(closed);
	} finally {
		if (original) {
			Object.defineProperty(globalThis, "browser", original);
		} else {
			Reflect.deleteProperty(globalThis, "browser");
		}
	}
});
