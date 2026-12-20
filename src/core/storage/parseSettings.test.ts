import { expect, test } from "bun:test";
import { defaultSettings } from "./defaultSettings";
import { parseSettings } from "./parseSettings";

test("同期設定の既定値から変更した項目を復元する", () => {
	const settings = { ...defaultSettings(), menus: false };
	expect(parseSettings({ ...settings })).toEqual(settings);
});

test("不正なインポートを拒否する", () => {
	for (const value of [null, [], { menus: 1 }, { unknown: false }])
		expect(() => parseSettings(value)).toThrow();
});
