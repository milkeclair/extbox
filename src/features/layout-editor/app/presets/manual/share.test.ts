import { expect, test } from "bun:test";
import { layoutKeys } from "../../../storageKeys";
import { restore } from "../../restore";
import { saveLayout } from "../automatic/save";
import { key } from "./key";
import { listPresets } from "./list";
import { removePreset } from "./remove";
import { writePresets } from "./save";

function storage(values: Record<string, unknown>) {
	return {
		get: async () => values,
		remove: async (id: string) => Reflect.deleteProperty(values, id),
		set: async (changes: Record<string, unknown>) =>
			Object.assign(values, changes),
	};
}

function setup() {
	const page = new URL("https://example.com/watch");
	const original = ["browser", "location"].map((name) => ({
		name,
		descriptor: Object.getOwnPropertyDescriptor(globalThis, name),
	}));
	const saved = { name: "PC", pattern: "/*", entries: [] };
	const shared = { ...saved, name: "ノート" };
	const local: Record<string, unknown> = {
		[layoutKeys.sites]: ["https://example.com/*"],
		[`layout-editor:${page.origin}`]: [saved],
	};

	const sync: Record<string, unknown> = { [layoutKeys.id]: true };
	const browser = { storage: { local: storage(local), sync: storage(sync) } };
	Object.defineProperty(globalThis, "browser", {
		value: browser,
		configurable: true,
	});
	Object.defineProperty(globalThis, "location", {
		value: page,
		configurable: true,
	});

	return { saved, shared, local, sync, original };
}

test("名前付き配置だけ共有し、既存の端末内の配置と選択は端末に残す", async () => {
	const { saved, shared, local, sync, original } = setup();
	try {
		await writePresets([shared, ...(await listPresets())]);
		expect(sync[key()]).toEqual([shared]);
		expect(local[key()]).toEqual([saved]);

		const list = await listPresets();
		expect(list.map((item) => item.name)).toEqual(["ノート", "PC"]);
		const other = { ...shared, name: "別ページ", pattern: "/other" };
		await writePresets([other, shared]);
		expect((await listPresets())[0]).toEqual(other);
		expect(await restore(() => true)).toEqual(shared);

		await saveLayout(list[1]);
		expect(await restore(() => true)).toEqual(list[1]);
		expect(sync[key()]).toEqual([other, shared]);
	} finally {
		cleanup(original);
	}
});

function cleanup(original: ReturnType<typeof setup>["original"]) {
	for (const { name, descriptor } of original) {
		if (descriptor) {
			Object.defineProperty(globalThis, name, descriptor);
		} else {
			Reflect.deleteProperty(globalThis, name);
		}
	}
}

test("設定で指定したサイト・保存元の配置だけを削除する", async () => {
	const { local, sync, shared, original } = setup();
	const origin = "https://other.example";
	const id = key(origin);
	local[id] = [shared];
	sync[id] = [shared, { ...shared, name: "残す" }];

	try {
		await removePreset(origin, shared);
		expect(sync[id]).toEqual([{ ...shared, name: "残す" }]);
		expect(local[id]).toEqual([shared]);

		await removePreset(origin, { name: shared.name, local: true });
		expect(local[id]).toBeUndefined();
		expect(local[key()]).toBeDefined();
	} finally {
		cleanup(original);
	}
});
