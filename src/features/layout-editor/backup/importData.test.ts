import { expect, test } from "bun:test";
import importData from "./importData";

const key = "layout-editor:https://example.com";
const preset = {
	name: "記事",
	id: "read",
	pattern: "/*",
	entries: [{ selector: "main", patch: { width: 640 } }],
};
const entry = {
	area: "sync",
	key,
	value: [preset],
	current: undefined,
} as const;

test("同じ名前またはIDの配置を残し、新しいプリセットだけ追加する", () => {
	const current = [{ ...preset, name: "優先" }];
	const added = { ...preset, name: "一覧", id: "list" };
	const value = [
		preset,
		{ ...preset, name: "優先", id: "duplicate" },
		added,
		added,
	];

	expect(importData({ ...entry, current, value })).toEqual([...current, added]);
	expect(importData({ ...entry, current })).toBeUndefined();
});

test("端末用の選択や自動保存を同期領域へ取り込まない", () => {
	const saved = {
		key: "layout-editor:last:https://example.com/news",
		value: { preset, revision: 1 },
	};
	expect(importData({ ...entry, ...saved, area: "local" })).toEqual(
		saved.value,
	);
	expect(() => importData({ ...entry, ...saved })).toThrow();
	expect(() => importData({ ...entry, key: `${key}/news` })).toThrow();
});

test("不正なグリッドや存在しない分割対象を拒否する", () => {
	for (const patch of [
		{ grid: {} },
		{ flow: 2 },
		{ width: -1 },
		{ hidden: 1 },
	]) {
		const value = [{ ...preset, entries: [{ selector: "main", patch }] }];

		expect(() => importData({ ...entry, value })).toThrow();
	}
});

test("編集バーの位置はサイト単位の端末設定として取り込む", () => {
	const saved = {
		...entry,
		area: "local",
		key: "layout-editor:toolbar:https://example.com",
		value: { x: 72, y: 340 },
	} as const;

	expect(importData(saved)).toEqual(saved.value);
	expect(() => importData({ ...saved, area: "sync" })).toThrow();
	expect(() => importData({ ...saved, key: `${saved.key}/news` })).toThrow();
	expect(() => importData({ ...saved, value: { x: 0, y: "top" } })).toThrow();
});
