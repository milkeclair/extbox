import { expect, test } from "bun:test";
import { shortcutFromEvent } from "@contracts/fromEvent";
import { defaultSettings } from "@extension/settings/schema/defaults";
import { parseSettings } from "@extension/settings/schema/parse";
import { applyShortcuts } from "../commands/apply";

const key = {
	code: "KeyD",
	ctrlKey: false,
	metaKey: false,
	shiftKey: true,
	altKey: false,
};

test("Mac の Command と他の OS の Ctrl を同じ値で保存する", () => {
	expect(
		shortcutFromEvent({ event: { ...key, metaKey: true }, isMac: true }),
	).toEqual(["Primary", "Shift", "D"]);
	expect(
		shortcutFromEvent({ event: { ...key, ctrlKey: true }, isMac: false }),
	).toEqual(["Primary", "Shift", "D"]);
	expect(shortcutFromEvent({ event: key, isMac: false })).toBeUndefined();
});

const feature = {
	id: "reader",
	info: { name: "例", description: "" },
	action: { title: "開く", command: true, async run() {} },
	commands: {
		next: {
			title: "次へ",
			shortcut: ["Alt", "Right"] as const,
			async run() {},
		},
	},
};
const defaults = defaultSettings([feature]);

test("複数のコマンドを個別に復元し、不正な割り当ては拒否する", () => {
	const settings = parseSettings(
		{ "@shortcut:reader": "Ctrl+Shift+D" },
		defaults,
	);
	expect(settings["@shortcut:reader.next"]).toEqual(["Alt", "Right"]);
	expect(() =>
		parseSettings({ "@shortcut:reader": "Ctrl+Ctrl+D" }, defaults),
	).toThrow();
});

test("同期したキーを差分だけ適用し、端末別に停止しても設定を残す", async () => {
	const registered = new Map([
		["reader", ""],
		["reader.next", "Alt+Right"],
	]);
	const changes: string[] = [];
	const api = {
		async getAll() {
			return Array.from(registered, ([name, shortcut]) => ({ name, shortcut }));
		},
		async update({ name, shortcut }: { name: string; shortcut?: string }) {
			registered.set(name, shortcut ?? "");
			changes.push(name);
		},
	};
	const settings = { ...defaults, "@shortcut:reader": "Alt+J" };
	const enabled = new Set(["reader"]);

	await applyShortcuts({
		features: [feature],
		activeIds: enabled,
		settings,
		api,
	});
	expect(changes).toEqual(["reader"]);
	await applyShortcuts({
		features: [feature],
		activeIds: new Set(),
		settings,
		api,
	});
	expect([...registered.values()]).toEqual(["", ""]);
	await applyShortcuts({
		features: [feature],
		activeIds: enabled,
		settings,
		api,
	});
	expect([...registered.values()]).toEqual(["Alt+J", "Alt+Right"]);
});

test("旧形式のキーを配列化し、修飾キーの順序を統一する", () => {
	const setting = "@shortcut:reader";
	const read = (value: unknown) =>
		parseSettings({ [setting]: value }, defaults)[setting];

	expect(read("Ctrl+Shift+D")).toEqual(["Primary", "Shift", "D"]);
	expect(read(["Shift", "Primary", "D"])).toEqual(["Primary", "Shift", "D"]);
	expect(read("")).toEqual([]);
	expect(read(["F12"])).toEqual(["F12"]);
	expect(() => read(["Primary", "Control", "D"])).toThrow();
	expect(() => read(["Alt", "Alt", "D"])).toThrow();
	expect(() => read(["Primary", "X+Y"])).toThrow();
});

test("Mac の物理 Control は Command と区別する", () => {
	expect(
		shortcutFromEvent({ event: { ...key, ctrlKey: true }, isMac: true }),
	).toEqual(["Control", "Shift", "D"]);
});
