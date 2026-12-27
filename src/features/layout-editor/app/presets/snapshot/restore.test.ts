import { expect, test } from "bun:test";
import type { Preset } from "./capture";
import { mergeEntries } from "./merge";
import { restorePreset } from "./restore";

function page() {
	const original = ["document", "HTMLElement"].map((name) => ({
		name,
		descriptor: Object.getOwnPropertyDescriptor(globalThis, name),
	}));
	const nodes = new Map<string, object[]>();
	const document = {
		body: { contains: () => true },
		querySelectorAll: (selector: string) => nodes.get(selector) ?? [],
	};

	Object.defineProperty(globalThis, "document", {
		value: document,
		configurable: true,
	});
	Object.defineProperty(globalThis, "HTMLElement", {
		value: Object,
		configurable: true,
	});

	return {
		nodes,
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

test("独立した非表示は先に復元し、重複と未生成の項目は一意になってから復元する", () => {
	using view = page();
	const entries = ["ready", "late", "duplicate"].map((selector) => ({
		selector,
		patch: { hidden: true },
	}));
	const ready = { id: "ready" };
	view.nodes.set("ready", [ready]);
	view.nodes.set("duplicate", [{}, {}]);

	expect(
		[...(restorePreset({ entries })?.keys() ?? [])].map((node) => node.id),
	).toEqual(["ready"]);

	view.nodes.set("late", [{}]);
	view.nodes.set("duplicate", [{}]);
	expect(restorePreset({ entries })?.size).toBe(entries.length);
});

test("グループと分割が重なるときは全員を待ち、復元後の参照番号を詰め直す", () => {
	using view = page();
	const entries: Preset["entries"] = [
		{ selector: "absent", patch: { hidden: true } },
		{
			selector: "left",
			patch: {
				flow: {
					axis: "width",
					gap: 0,
					parts: [
						{ tile: 1, weight: 1 },
						{ tile: 2, weight: 1 },
					],
				},
			},
		},
		{ selector: "right", patch: { group: "pair" } },
		{ selector: "last", patch: { group: "pair" } },
	];

	view.nodes.set("left", [{}]);
	view.nodes.set("right", [{}]);
	expect(restorePreset({ entries })).toBeUndefined();

	view.nodes.set("last", [{}]);
	expect(restorePreset({ entries })?.values().next().value?.flow).toEqual({
		axis: "width",
		gap: 0,
		parts: [
			{ tile: 0, weight: 1 },
			{ tile: 1, weight: 1 },
		],
	});
});

test("共通の幅を更新し、今のページで削除した変更は戻さず他ページの非表示は残す", () => {
	using view = page();
	view.nodes.set("common", [{}]);
	view.nodes.set("removed", [{}]);
	const home = { selector: "home", patch: { hidden: true } };
	const updated = { selector: "common", patch: { width: 600 } };
	const profile = { selector: "profile", patch: { hidden: true } };

	const merged = mergeEntries(
		[
			home,
			{ selector: "common", patch: { width: 400 } },
			{ selector: "removed", patch: { hidden: true } },
		],
		[updated, profile],
	);
	expect(merged).toEqual([updated, profile, home]);
});

test("別ページの分割を保持して参照を振り直し、同じ対象の再編集時は古い分割を外す", () => {
	using view = page();
	view.nodes.set("left", [{}]);
	const split: Preset["entries"] = [
		{
			selector: "left",
			patch: {
				flow: {
					axis: "width",
					gap: 0,
					parts: [
						{ tile: 0, weight: 1 },
						{ tile: 1, weight: 1 },
					],
				},
			},
		},
		{ selector: "right", patch: {} },
	];
	const extra = { selector: "extra", patch: { hidden: true } };
	const merged = mergeEntries(split, [extra]);
	expect(merged[1].patch.flow).toMatchObject({
		parts: [
			{ tile: 1, weight: 1 },
			{ tile: 2, weight: 1 },
		],
	});
	const changed = { selector: "left", patch: { width: 550 } };
	expect(mergeEntries(split, [changed])).toEqual([changed]);
});

test("中の操作が変わっても同じ枠の寸法を復元し、保存時に古い条件と重ねない", () => {
	using view = page();
	const root = 'main[data-component="workspace"] > div > section';
	const old = ["add", "open"]
		.map((key) => `${root}:has(button[data-action="${key}"])`)
		.join(",");
	const panel = new HTMLElement();
	view.nodes.set(root, [panel]);
	const entries = [{ selector: old, patch: { width: 700 } }];
	expect(restorePreset({ entries })?.get(panel)?.box).toMatchObject({
		width: 700,
	});

	const edit = { selector: root, patch: { width: 800 } };
	expect(mergeEntries(entries, [edit])).toEqual([edit]);
});

test("曖昧な枠や非表示の操作を、別の操作がある枠に引き継がない", () => {
	using view = page();
	const root = "form#settings > div";
	const selector = `${root}:has(button[data-action="save"])`;
	view.nodes.set(root, [{}, {}]);
	const entries = [{ selector, patch: { height: 160 } }];
	expect(restorePreset({ entries })).toBeUndefined();

	view.nodes.set(root, [{}]);
	expect(
		restorePreset({ entries: [{ selector, patch: { hidden: true } }] }),
	).toBeUndefined();
	view.nodes.set(selector, [{}, {}]);
	expect(restorePreset({ entries })).toBeUndefined();
});

test("旧形式の推定先が別の設定と重なっても完全一致した幅は復元する", () => {
	using view = page();
	const root = "main#workspace > div";
	const current = { selector: root, patch: { width: 800 } };
	const older = {
		selector: `${root}:has(button[data-action="save"])`,
		patch: { width: 600 },
	};
	const panel = new HTMLElement();
	view.nodes.set(root, [panel]);

	expect(
		restorePreset({ entries: [older, current] })?.get(panel)?.box,
	).toMatchObject({ width: 800 });
});
