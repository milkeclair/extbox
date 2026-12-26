import { expect, test } from "bun:test";
import { history } from "./editor/editing/history";
import { saveLayout } from "./presets/automatic/save";
import type { Preset } from "./presets/snapshot/capture";
import { editLayout } from "./presets/snapshot/editLayout";
import { restorePreset } from "./presets/snapshot/restore";
import { restore } from "./session/restore";
import { presetSelection } from "./session/selection";

const page = new URL("https://example.com/profile");
const named = `layout-editor:${page.origin}`;

function fixture() {
	const shared: Preset = {
		id: "desktop",
		name: "共通",
		pattern: "/*",
		entries: [
			{ selector: "aside#home", patch: { hidden: true } },
			{ selector: "main#feed", patch: { width: 400 } },
		],
	};

	const device = { ...shared, id: "other", local: true as const };
	const local = { [named]: [device] };
	const sync = { [named]: [shared] };

	Object.assign(local, { "layout-editor:sites": [`${page.origin}/*`] });
	Object.assign(sync, { "layout-editor": true });

	function area(values: Record<string, unknown>) {
		return {
			get: async () => structuredClone(values),
			set: async (changes: object) => Object.assign(values, changes),
		};
	}

	const feed = { localName: "main", id: "feed", isConnected: true };
	const document = {
		body: { contains: () => true },
		querySelectorAll: (selector: string) =>
			selector === "main#feed" ? [feed] : [],
	};
	const storage = { local: area(local), sync: area(sync) };
	const entries: [string, unknown][] = [
		["location", page],
		["document", document],
		["browser", { storage }],
		["HTMLElement", Object],
	];

	const originals = entries.map(([name]) => ({
		name,
		descriptor: Object.getOwnPropertyDescriptor(globalThis, name),
	}));

	for (const [name, value] of entries) {
		Object.defineProperty(globalThis, name, { value, configurable: true });
	}

	return {
		shared,
		device,
		local,
		sync,
		[Symbol.dispose]() {
			for (const { name, descriptor } of originals) {
				if (descriptor) {
					Object.defineProperty(globalThis, name, descriptor);
				} else {
					Reflect.deleteProperty(globalThis, name);
				}
			}
		},
	};
}

function restored(preset: Parameters<typeof restorePreset>[0]) {
	const result = restorePreset(preset);

	if (!result) {
		throw Error("配置を復元できません");
	}

	return result;
}

test("編集と取り消しの履歴に合わせて同名の共有配置と端末内配置を区別する", async () => {
	using store = fixture();
	const { shared, device, local, sync } = store;

	const selected = presetSelection();
	const initial = restored(shared);
	const other = restored(device);

	const edits = history(initial, selected.inherit);
	selected.remember(initial, { presets: [shared] });
	const [feed] = initial.keys();
	edits.commit(new Map([[feed, { box: { width: 600 } }]]));
	edits.commit(other);
	selected.remember(other, { presets: [device] });
	edits.undo();

	await selected.save(edits.current, () => true);
	expect(sync[named][0].entries).toEqual([
		{ selector: "main#feed", patch: { width: 600 } },
		shared.entries[0],
	]);
	expect(local[named][0]).toEqual(device);

	edits.redo();
	edits.commit(new Map());
	await selected.save(edits.current, () => true);
	expect(local[named][0].entries).toEqual([device.entries[0]]);
	expect(sync[named][0].entries).toHaveLength(2);
});

test("編集中に削除された配置を完了操作で復活させない", async () => {
	using store = fixture();
	const selected = presetSelection();
	const initial = new Map();
	const changed = new Map();
	selected.remember(initial, { presets: [store.shared] });
	selected.inherit(initial, changed);
	store.sync[named] = [];

	await expect(selected.save(changed, () => true)).rejects.toThrow("削除");
	expect(store.sync[named]).toEqual([]);
});

test("完了は編集先だけを更新し、継承した幅を保存しない", async () => {
	using store = fixture();
	const { shared, sync } = store;
	const custom = {
		...shared,
		id: "page",
		name: "個別",
		pattern: "/profile",
		entries: [],
	};
	sync[named] = [shared, custom];
	const base = restored(shared);
	const [feed] = base.keys();
	const edit = new Map([[feed, { box: { width: 400, height: 300 } }]]);
	const selected = presetSelection();
	selected.remember(base, { presets: [shared, custom] });
	selected.inherit(base, edit);
	await selected.save(edit, () => true);

	expect(sync[named][0]).toEqual(shared);
	expect(sync[named][1]).toEqual({
		...custom,
		entries: [{ selector: "main#feed", patch: { height: 300 } }],
	});
});

test("再読込後の共通編集にページ別の高さを持ち込まない", async () => {
	using store = fixture();
	const auto = {
		name: "自動保存",
		pattern: page.pathname,
		entries: [{ selector: "main#feed", patch: { height: 300 } }],
	};

	await saveLayout(auto);
	await saveLayout(store.shared);
	const active = await restore(() => true);

	if (!active) {
		throw Error("配置を復元できません");
	}

	expect(active.target).toEqual(store.shared);
	const preview = editLayout(active.sources, active.target);
	const [feed] = preview.keys();
	expect(restored(active).get(feed)?.box?.height).toBe(
		auto.entries[0].patch.height,
	);
	expect(preview.get(feed)?.box?.height).toBeUndefined();

	const selected = presetSelection();
	selected.remember(preview, {
		presets: active.sources,
		target: active.target,
	});
	const edit = new Map([[feed, { box: { width: 600 } }]]);
	selected.inherit(preview, edit);
	await selected.save(edit, () => true);

	expect(store.sync[named][0].entries[0].patch).toEqual({ width: 600 });
	await saveLayout(auto);
	expect((await restore(() => true))?.target).toEqual(auto);
});
