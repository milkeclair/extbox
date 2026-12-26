import { expect, test } from "bun:test";
import { layoutKeys } from "../../../storage/storageKeys";
import { restore } from "../../session/restore";
import { key as lastKey } from "../automatic/key";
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

	return {
		saved,
		shared,
		local,
		sync,
		[Symbol.dispose]() {
			for (const { name, descriptor } of original) {
				if (descriptor) {
					Object.defineProperty(globalThis, name, descriptor);
				} else {
					Reflect.deleteProperty(globalThis, name);
				}
			}
		},
	};
}

test("名前付き配置だけ共有し、既存の端末内の配置と選択は端末に残す", async () => {
	using fixture = setup();
	const { saved, shared, local, sync } = fixture;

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
});

test("設定で指定したサイト・保存元の配置だけを削除する", async () => {
	using fixture = setup();
	const { local, sync, shared } = fixture;
	const origin = "https://other.example";
	const id = key(origin);
	local[id] = [shared];
	sync[id] = [shared, { ...shared, name: "残す" }];

	await removePreset(origin, shared);
	expect(sync[id]).toEqual([{ ...shared, name: "残す" }]);
	expect(local[id]).toEqual([shared]);

	await removePreset(origin, { name: shared.name, local: true });
	expect(local[id]).toBeUndefined();
	expect(local[key()]).toBeDefined();
});

test("他端末が同じ配置を更新したら選択を維持し、別の配置の更新には追従しない", async () => {
	using fixture = setup();
	const { shared } = fixture;

	await writePresets([shared]);
	await saveLayout(shared);

	const updated = {
		...shared,
		entries: [{ selector: "#side", patch: { hidden: true } }],
	};
	await writePresets([{ ...shared, name: "別の配置" }, updated]);
	expect(await restore(() => true)).toEqual(updated);

	await removePreset(location.origin, shared);
	expect(await restore(() => true)).toBeUndefined();
});

test("選択は ID で記録し、同名の別プリセットへは切り替えない", async () => {
	using fixture = setup();
	const { local, sync, shared } = fixture;

	const selected = { ...shared, id: "first" };
	await saveLayout(selected);
	expect(local[lastKey()]).toBeUndefined();

	const renamed = { ...selected, name: "新しい名前" };
	sync[key()] = [{ ...shared, id: "second" }, renamed];
	expect(await restore(() => true)).toEqual(renamed);

	sync[key()] = [{ ...shared, id: "second" }];
	expect(await restore(() => true)).toBeUndefined();
});

test("旧形式の名前付きコピーは最新版を参照し、個別編集の自動保存はそのまま復元する", async () => {
	using fixture = setup();
	const { local, sync, shared } = fixture;

	const updated = { ...shared, pattern: "/watch" };
	local[lastKey()] = shared;
	sync[key()] = [updated];
	expect(await restore(() => true)).toEqual(updated);

	const automatic = { ...shared, name: "自動保存" };
	local[lastKey()] = automatic;
	expect(await restore(() => true)).toEqual(automatic);
});

test("サイト全体・階層・カスタム・個別のうち直近の一致を使う", async () => {
	using fixture = setup();
	const { shared } = fixture;

	const site = { ...shared, id: "site" };
	const folder = { ...shared, id: "folder", pattern: "/user/*" };
	const custom = { ...shared, id: "custom", pattern: "/user/*/posts" };
	const exact = { ...shared, id: "exact", pattern: "/user/a/posts" };

	await writePresets([exact, folder, custom, site]);

	for (const [path, preset] of [
		["/user/a/posts", exact],
		["/home", site],
		["/user/b", folder],
		["/user/a/posts", custom],
	] as const) {
		location.pathname = path;
		await saveLayout(preset);
	}

	for (const [path, preset] of [
		["/user/a/posts", custom],
		["/user/b/posts", custom],
		["/user/b", folder],
		["/home", site],
	] as const) {
		location.pathname = path;
		expect(await restore(() => true)).toEqual(preset);
	}
});

test("後からの個別編集とサイト全体の再選択、削除を反映する", async () => {
	using fixture = setup();
	const { shared } = fixture;
	const page = { ...shared, name: "個別", pattern: "/watch" };
	const edited = { ...page, name: "自動保存" };

	await writePresets([page, shared]);
	await saveLayout(page);
	await saveLayout(shared);
	expect(await restore(() => true)).toEqual(shared);
	await saveLayout(edited);
	expect(await restore(() => true)).toEqual(edited);
	await saveLayout(shared);
	expect(await restore(() => true)).toEqual(shared);
	await saveLayout(page);
	await removePreset(location.origin, page);
	expect(await restore(() => true)).toEqual(shared);
	await removePreset(location.origin, shared);
	expect(await restore(() => true)).toEqual(edited);
});
