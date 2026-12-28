import { expect, test } from "bun:test";
import { sequence } from "./sequence";

const size = 180;
const height = 820;
const gap = 10;
const count = 3;
const windows = 3;

const items = Array.from({ length: 30 }, (_value, index) => ({
	node: {},
	y: index * size,
	size,
	full: false,
}));

const distance = items.length * size;

for (const mode of ["grid", "masonry"] as const) {
	const rule = {
		selector: "article",
		direction: "vertical",
		mode,
		gap,
		count,
	} as const;

	test(`${mode}で項目の追加が遅れても前後の画面端に一覧が残る`, () => {
		const arrange = sequence();
		const windowed = items.map((item) => ({ ...item, y: item.y + distance }));
		const bottom = distance * windows;
		const { positions, delta } = arrange(windowed, {
			top: distance + height,
			height,
			bottom,
			rule,
		});

		const above = distance - height * 2;
		const below = distance * 2 + height;
		const last = positions[positions.length - 1];

		expect(positions[0].offset + delta(above, height)).toBeCloseTo(above);
		expect(last.offset + size + delta(below, height)).toBeCloseTo(
			below + height,
		);
	});

	test(`${mode}で上へ戻る途中、見切れた先頭行が伸びても逆行しない`, () => {
		const arrange = sequence();
		const top = 240;
		const step = 70;
		const previous = arrange(items, { top, height, rule });

		const grown = items.map((item, index) => ({
			...item,
			size: index === 1 ? size * 2 : size,
			y: index > 1 ? item.y + size : item.y,
		}));
		const current = arrange(grown, { top: top - step, height, rule });

		for (const [index, slot] of previous.positions.slice(0, count).entries()) {
			expect(
				current.positions[index].offset - (top - step),
			).toBeGreaterThanOrEqual(slot.offset - top);
		}
	});
}

test("Masonryの先頭項目が戻るまで、段差のある各列が画面上端を覆う", () => {
	const arrange = sequence();
	const rule = {
		selector: "article",
		direction: "vertical",
		mode: "masonry",
		gap,
		count,
	} as const;
	const view = { top: height, height, rule };
	arrange(items, view);

	const { positions, delta } = arrange(items.slice(count + 1), view);
	const top = size * 2;
	const shifted = delta(top, height);

	for (const slot of positions.slice(0, count)) {
		expect(slot.offset + shifted).toBeLessThanOrEqual(top);
	}
});
