import { expect, test } from "bun:test";
import { sequence } from "./sequence";

const size = 140;
const items = Array.from({ length: 24 }, (_value, index) => ({
	node: {},
	size,
	y: index * size,
	full: false,
}));
const view = { top: 1200, height: 820 };
const common = {
	selector: "article",
	direction: "vertical",
	gap: 10,
	count: 3,
} as const;

for (const mode of ["grid", "masonry"] as const) {
	test(`${mode}は先頭の削除と再挿入で残った項目を動かさない`, () => {
		const arrange = sequence();
		const options = { ...view, rule: { ...common, mode } };
		const original = arrange(items, options);
		const remaining = items.slice(1).map((item) => ({ ...item, node: {} }));

		expect(arrange(remaining, options)).toEqual(original.slice(1));
		expect(arrange(items, options)).toEqual(original);
	});

	test(`${mode}は幅が狭くなったら列の記録を破棄する`, () => {
		const arrange = sequence();
		const rule = { ...common, mode };
		arrange(items, { ...view, rule });
		const slots = arrange(items, { ...view, rule: { ...rule, count: 1 } });

		expect(slots.every((slot) => slot.track === 0)).toBe(true);
	});
}

test("Masonryは高さの違う項目が先頭から消えても各列の位置を維持する", () => {
	const arrange = sequence();
	const options = { ...view, rule: { ...common, mode: "masonry" as const } };
	const difference = 40;
	const varied = items.map((item, index) => ({
		...item,
		size: size + (index % 2 ? difference : -difference),
		y: item.y - (index % 2) * difference,
	}));
	const original = arrange(varied, options);

	expect(arrange(varied.slice(1), options)).toEqual(original.slice(1));
});
