import { expect, test } from "bun:test";
import { panelSettings } from "./panel";

const feature = { id: "reader", settings: { zoom: 1, compact: false } };
const panel = {
	feature,
	settings: { "reader.zoom": 2, "other.compact": true },
	run() {},
};

test("パネルは自身の機能の保存値と初期値を組み合わせる", () => {
	expect(panelSettings(feature, panel).settings).toEqual({
		zoom: 2,
		compact: false,
	});
});

test("同じ設定項目を持つ別の機能をパネルに渡すと拒否する", () => {
	const other = { settings: { ...feature.settings } };

	expect(() => panelSettings(other, panel)).toThrow("このパネルの機能定義");
});
