import { expect, test } from "bun:test";
import { defaultSettings } from "./defaultSettings";
import { parseSettings } from "./parseSettings";

test("同期設定を復元する", () =>
	expect(parseSettings(defaultSettings())).toEqual(defaultSettings()));

test("不正なインポートを拒否する", () => {
	for (const value of [null, [], { menus: 1 }, { unknown: false }])
		expect(() => parseSettings(value)).toThrow();
});
