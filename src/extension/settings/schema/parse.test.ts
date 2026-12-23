import { expect, test } from "bun:test";
import { featureValues } from "../feature/values";
import { defaultSettings } from "./defaults";
import { parseSettings } from "./parse";

test("同期設定の既定値から変更した項目を復元する", () => {
	const settings = { ...defaultSettings([]), menus: false };
	expect(parseSettings({ ...settings }, defaultSettings([]))).toEqual(settings);
});

test("不正なインポートを拒否する", () => {
	for (const value of [null, [], { menus: 1 }, { unknown: false }]) {
		expect(() => parseSettings(value, defaultSettings([]))).toThrow();
	}
});

const values = { word: "検索", limit: 10, enabled: true };
const defaults = defaultSettings([
	{ id: "sample", info: { name: "例", description: "" }, settings: values },
]);

test("機能の初期値と変更した項目を組み合わせ、ほかの機能の値を含めない", () => {
	const saved = parseSettings(
		{ "sample.word": "", "sample.limit": 0, "sample.enabled": false },
		defaults,
	);
	expect(featureValues({ id: "sample", defaults: values, saved })).toEqual({
		word: "",
		limit: 0,
		enabled: false,
	});
	expect(featureValues({ id: "other", defaults: values, saved })).toEqual(
		values,
	);
});

test("設定ごとに型を検証し、有限でない数値も拒否する", () => {
	for (const invalid of [
		{ "sample.limit": "5" },
		{ "sample.word": true },
		{ "sample.limit": Infinity },
	]) {
		expect(() => parseSettings(invalid, defaults)).toThrow();
	}
});
