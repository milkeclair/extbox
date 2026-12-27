import { expect, test } from "bun:test";
import { lanes } from "./lanes";
import { place } from "./place";
import type { GridRule } from "./rule";
import { validateGrid } from "./validate";

const rule: GridRule = {
	selector: "article",
	mode: "grid",
	direction: "vertical",
	gap: 10,
	count: 2,
};
const items = [{ size: 120 }, { size: 60 }, { size: 80 }, { size: 100 }];

test("Gridは最長の項目に揃え、Masonryは短い列の末尾に置く", () => {
	expect(place(items, rule)).toEqual([
		{ track: 0, offset: 0 },
		{ track: 1, offset: 0 },
		{ track: 0, offset: 130 },
		{ track: 1, offset: 130 },
	]);
	expect(place(items, { ...rule, mode: "masonry" })).toEqual([
		{ track: 0, offset: 0 },
		{ track: 1, offset: 0 },
		{ track: 1, offset: 70 },
		{ track: 0, offset: 130 },
	]);
});

test("途中に別の領域があれば全列を使い、その下から再開する", () => {
	const entries = [...items.slice(0, 2), { full: true, size: 50 }, items[2]];
	expect(place(entries, { ...rule, mode: "masonry" }).slice(2)).toEqual([
		{ track: 0, offset: 130 },
		{ track: 0, offset: 190 },
	]);
});

test("表示幅と間隔に収まる列数に制限し、横送り時の段数は保持する", () => {
	const narrow = 320;
	const wide = 840;
	expect(lanes(narrow, rule)).toBe(1);
	expect(lanes(wide, rule)).toBe(rule.count);
	expect(lanes(narrow, { ...rule, direction: "horizontal" })).toBe(rule.count);
});

test("読み込んだ設定の不正な個数と選択条件を拒否する", () => {
	expect(() => validateGrid({ ...rule, count: 0 })).toThrow();
	expect(() => validateGrid({ ...rule, selector: "article,header" })).toThrow();
	expect(() => validateGrid({ ...rule, gap: Number.NaN })).toThrow();
	expect(() =>
		validateGrid({ ...rule, selector: 'div[data-testid="card"]:has(article)' }),
	).not.toThrow();
});
