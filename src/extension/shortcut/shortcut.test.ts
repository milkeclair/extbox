import { expect, test } from "bun:test";
import { defaultSettings } from "@extension/settings/schema/defaults";
import { parseSettings } from "@extension/settings/schema/parse";
import { applyShortcuts } from "../commands/apply";
import { shortcutFromEvent } from "./fromEvent";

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
	).toBe("Ctrl+Shift+D");
	expect(
		shortcutFromEvent({ event: { ...key, ctrlKey: true }, isMac: false }),
	).toBe("Ctrl+Shift+D");
	expect(shortcutFromEvent({ event: key, isMac: false })).toBeUndefined();
});

const feature = {
	id: "reader",
	info: { name: "例", description: "" },
	action: { title: "開く", command: true, async run() {} },
	commands: { next: { title: "次へ", shortcut: "Alt+Right", async run() {} } },
};
const defaults = defaultSettings([feature]);

test("複数のコマンドを個別に復元し、不正な割り当ては拒否する", () => {
	const settings = parseSettings(
		{ "@shortcut:reader": "Ctrl+Shift+D" },
		defaults,
	);
	expect(settings["@shortcut:reader.next"]).toBe("Alt+Right");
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
