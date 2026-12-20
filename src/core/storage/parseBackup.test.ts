import { expect, test } from "bun:test";
import { defaultSettings } from "./defaultSettings";
import { parseBackup } from "./parseBackup";

test("旧版のバックアップから廃止済みの項目を除いてテーマと設定を復元する", () => {
	const restored = parseBackup({
		version: 1,
		settings: { menus: false, "clean-url": true, "clean-url.stripHash": true },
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
