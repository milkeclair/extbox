import { expect, test } from "bun:test";
import { defaultSettings } from "@extension/settings/schema/defaults";
import { keys } from "@extension/settings/schema/keys";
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

test("バックアップの表示順を復元し、順序のない設定は登録順で開く", () => {
	const defaults = defaultSettings([]);
	const read = (settings: Record<string, string>) =>
		parseBackup({ version: 1, theme: "light", settings }, defaults).settings[
			keys.order
		];
	expect(read({ [keys.order]: "beta,alpha" })).toBe("beta,alpha");
	expect(read({})).toBe("");
});
