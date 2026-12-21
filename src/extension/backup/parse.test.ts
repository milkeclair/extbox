import { expect, test } from "bun:test";
import { defaultSettings } from "@extension/settings/defaults";
import { parseBackup } from "./parse";

test("バックアップからテーマと設定を復元する", () => {
	const restored = parseBackup(
		{
			version: 1,
			settings: { menus: false },
			theme: "dark",
		},
		defaultSettings([]),
	);
	expect(restored).toEqual({
		settings: { ...defaultSettings([]), menus: false },
		theme: "dark",
	});
});

test("不明な形式のバックアップを保存前に拒否する", () => {
	expect(() => parseBackup(null, defaultSettings([]))).toThrow();
	expect(() =>
		parseBackup(
			{ version: 2, settings: {}, theme: "light" },
			defaultSettings([]),
		),
	).toThrow();
	expect(() =>
		parseBackup(
			{ version: 1, settings: {}, theme: "system" },
			defaultSettings([]),
		),
	).toThrow();
});
