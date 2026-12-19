import { expect, test } from "bun:test";
import { parseBackup } from "./storage/backup";
import { defaultSettings, parseSettings } from "./storage/sync";

test("同期設定を復元する", () =>
	expect(parseSettings(defaultSettings())).toEqual(defaultSettings()));

test("不正なインポートを拒否する", () => {
	for (const value of [null, [], { menus: 1 }, { unknown: false }])
		expect(() => parseSettings(value)).toThrow();
});

test("バックアップからテーマと設定値を読み取る", () => {
	const restored = parseBackup({
		version: 1,
		settings: { menus: false },
		theme: "dark",
	});
	expect(restored).toEqual({
		settings: { ...defaultSettings(), menus: false },
		theme: "dark",
	});
});

test("不明な形式のバックアップを保存前に拒否する", () => {
	expect(() => parseBackup(null)).toThrow();
	expect(() =>
		parseBackup({ version: 2, settings: {}, theme: "light" }),
	).toThrow();
	expect(() => parseBackup({ version: 1, settings: {}, theme: 123 })).toThrow();
});
